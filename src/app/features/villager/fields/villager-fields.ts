import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import {
  calculatePolygonAreaHectares,
  computeBounds,
  computeGeometryCentroid,
  createGeoProjector,
  createInverseGeoProjector,
  extractGeometriesFromAnyGeoJson,
  GeoJsonBounds,
  GeoJsonGeometry,
  geometryToSvg,
  parseGeometry,
} from '../../shared/utils/geojson.utils';
import {
  FarmerFieldProfile,
  VillageBoundaryContext,
  VillagerField,
  VillagerFieldPayload,
  VillagerPortalService,
} from '../services/villager-portal.service';

interface ProjectedFieldPolygon {
  id: string;
  field: VillagerField;
  pathData: string;
  centroid: { x: number; y: number } | null;
  fillColor: string;
  strokeColor: string;
}

const VIEWBOX_WIDTH = 800;
const VIEWBOX_HEIGHT = 480;
const PADDING = 28;
const DEFAULT_CENTER: [number, number] = [77.209, 28.6139];
const FIELD_FILL_PALETTE = [
  'rgba(16, 185, 129, 0.36)',
  'rgba(20, 184, 166, 0.36)',
  'rgba(132, 204, 22, 0.36)',
  'rgba(14, 165, 233, 0.34)',
  'rgba(245, 158, 11, 0.34)',
];

@Component({
  selector: 'app-villager-fields',
  imports: [CommonModule, RouterLink],
  templateUrl: './villager-fields.html',
  styleUrl: './villager-fields.scss',
})
export class VillagerFields implements OnInit {
  private readonly portalService = inject(VillagerPortalService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  private readonly mapSvg = viewChild<ElementRef<SVGSVGElement>>('mapSvg');

  // Data state
  protected readonly fields = signal<VillagerField[]>([]);
  protected readonly villageBoundary = signal<VillageBoundaryContext | null>(null);
  protected readonly farmerProfile = signal<FarmerFieldProfile | null>(null);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly searchQuery = signal<string>('');

  // Form & editing state
  protected readonly editingField = signal<VillagerField | null>(null);
  protected readonly selectedFieldId = signal<string | null>(null);
  protected readonly focusedFieldId = signal<string | null>(null);
  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly formError = signal<string | null>(null);

  // Required farmer field attributes
  protected readonly plotNo = signal<string>('');
  protected readonly khataNo = signal<string>('');
  protected readonly areaHectare = signal<string>('');
  protected readonly ownerName = signal<string>('');
  protected readonly guardianName = signal<string>('');
  protected readonly residence = signal<string>('');
  protected readonly villagerIdForAdmin = signal<string>('');

  // Geofence drawing & GeoJSON state
  protected readonly isDrawing = signal<boolean>(false);
  protected readonly draftVertices = signal<Array<[number, number]>>([]);
  protected readonly draftGeometry = signal<GeoJsonGeometry | null>(null);
  protected readonly showGeoJsonEditor = signal<boolean>(false);
  protected readonly rawGeoJsonInput = signal<string>('');
  protected readonly gpsAnchor = signal<[number, number] | null>(null);
  protected readonly isLocatingGps = signal<boolean>(false);

  // Map viewport & hover tooltip state
  protected readonly hoveredField = signal<VillagerField | null>(null);
  protected readonly tooltipPos = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  protected readonly cursorSvgPoint = signal<{ x: number; y: number } | null>(null);
  protected readonly zoom = signal<number>(1);
  protected readonly pan = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  protected readonly isPanning = signal<boolean>(false);

  private dragStart: { clientX: number; clientY: number; panX: number; panY: number } | null = null;
  private dragMoved = false;

  protected readonly isAdminUser = computed(
    () => this.authService.currentUserRole().trim().toLowerCase() === 'admin',
  );

  protected readonly filteredFields = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = this.fields();
    if (!q) return list;
    return list.filter((f) =>
      [f.plot_no, f.khata_no, f.owner_name, f.guardian_name, f.residence]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q)),
    );
  });

  protected readonly activeDraftAreaHectares = computed(() => {
    const geom = this.currentDraftPolygonGeometry();
    if (!geom) return 0;
    return calculatePolygonAreaHectares(geom);
  });

  protected readonly currentDraftPolygonGeometry = computed<GeoJsonGeometry | null>(() => {
    const verts = this.draftVertices();
    if (verts.length >= 3) {
      const closed = [...verts, verts[0]];
      return { type: 'Polygon', coordinates: [closed] };
    }
    return this.draftGeometry();
  });

  protected readonly draftVertexCount = computed(() => {
    const verts = this.draftVertices();
    if (verts.length > 0) return verts.length;
    const geom = this.draftGeometry();
    return this.countGeometryVertices(geom);
  });

  protected readonly mapTransform = computed(
    () => `translate(${this.pan().x}px, ${this.pan().y}px) scale(${this.zoom()})`,
  );

  protected readonly activeBounds = computed<GeoJsonBounds>(() => {
    const geometries: GeoJsonGeometry[] = [];
    const focusedId = this.focusedFieldId();

    if (focusedId) {
      const focused = this.fields().find((f) => f.id === focusedId);
      const geom = focused ? parseGeometry(focused.geojson) : null;
      if (geom) geometries.push(geom);
    }

    if (geometries.length === 0) {
      for (const field of this.fields()) {
        const g = parseGeometry(field.geojson);
        if (g) geometries.push(g);
      }
      const vb = this.villageBoundary()?.geometry ? parseGeometry(this.villageBoundary()?.geometry) : null;
      if (vb) geometries.push(vb);

      const draft = this.currentDraftPolygonGeometry();
      if (draft) geometries.push(draft);
    }

    const computedBounds = computeBounds(geometries);
    if (computedBounds) {
      const spanX = computedBounds.maxX - computedBounds.minX;
      const spanY = computedBounds.maxY - computedBounds.minY;
      const padX = spanX > 0 ? spanX * 0.14 : 0.002;
      const padY = spanY > 0 ? spanY * 0.14 : 0.0014;
      return {
        minX: computedBounds.minX - padX,
        maxX: computedBounds.maxX + padX,
        minY: computedBounds.minY - padY,
        maxY: computedBounds.maxY + padY,
      };
    }

    const [cx, cy] = this.gpsAnchor() ?? DEFAULT_CENTER;
    return {
      minX: cx - 0.0025,
      maxX: cx + 0.0025,
      minY: cy - 0.0015,
      maxY: cy + 0.0015,
    };
  });

  protected readonly mapProjection = computed(() => {
    const bounds = this.activeBounds();
    const project = createGeoProjector(bounds, {
      width: VIEWBOX_WIDTH,
      height: VIEWBOX_HEIGHT,
      padding: PADDING,
    });
    const unproject = createInverseGeoProjector(bounds, {
      width: VIEWBOX_WIDTH,
      height: VIEWBOX_HEIGHT,
      padding: PADDING,
    });

    const vbGeom = this.villageBoundary()?.geometry
      ? parseGeometry(this.villageBoundary()?.geometry)
      : null;
    const villagePath = vbGeom ? geometryToSvg(vbGeom, project).pathData : '';

    const polygons: ProjectedFieldPolygon[] = [];
    const fieldsList = this.fields();
    fieldsList.forEach((field, idx) => {
      const geom = parseGeometry(field.geojson);
      if (!geom) return;
      const { pathData, points } = geometryToSvg(geom, project);
      if (!pathData) return;
      const centroid = computeGeometryCentroid(points, geom, project);
      const isSelected =
        this.selectedFieldId() === field.id || this.editingField()?.id === field.id;
      polygons.push({
        id: field.id,
        field,
        pathData,
        centroid,
        fillColor: isSelected
          ? 'rgba(249, 115, 22, 0.34)'
          : FIELD_FILL_PALETTE[idx % FIELD_FILL_PALETTE.length],
        strokeColor: isSelected ? '#ea580c' : '#0f5132',
      });
    });

    // Draft polygon or vertices being drawn
    const draftPts = this.draftVertices().map(([lon, lat]) => project(lon, lat));
    let draftPath = '';
    if (draftPts.length >= 2) {
      draftPath = draftPts
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`)
        .join(' ');
      if (draftPts.length >= 3) {
        draftPath += ' Z';
      }
    } else if (this.draftGeometry() && this.draftVertices().length === 0) {
      draftPath = geometryToSvg(this.draftGeometry()!, project).pathData;
    }

    const gpsPoint = this.gpsAnchor()
      ? project(this.gpsAnchor()![0], this.gpsAnchor()![1])
      : null;

    return {
      project,
      unproject,
      villagePath,
      polygons,
      draftPts,
      draftPath,
      gpsPoint,
    };
  });

  protected readonly rubberBandPath = computed(() => {
    if (!this.isDrawing()) return '';
    const pts = this.mapProjection().draftPts;
    const cursor = this.cursorSvgPoint();
    if (pts.length === 0 || !cursor) return '';
    const last = pts[pts.length - 1];
    return `M${last.x},${last.y} L${cursor.x},${cursor.y}`;
  });

  ngOnInit(): void {
    this.prefillFarmerDefaultsFromAuth();
    this.loadFields();
  }

  loadFields(): void {
    this.isLoading.set(true);
    this.portalService.getFields().subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        if (res?.body?.success) {
          const data = res.body.data;
          this.fields.set(data?.items || []);
          this.villageBoundary.set(data?.villageBoundary || null);
          this.farmerProfile.set(data?.farmerProfile || null);
          if (!this.editingField()) {
            this.prefillFarmerDefaultsFromProfile(data?.farmerProfile || null);
          }
        } else {
          this.notification.error(
            res?.error?.message || res?.body?.message || 'Failed to load field geofences',
          );
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.notification.error(err?.error?.message || 'Failed to load field geofences');
      },
    });
  }

  private prefillFarmerDefaultsFromAuth(): void {
    const user = this.authService.currentUser();
    if (!user) return;
    if (!this.ownerName() && user.fullName) this.ownerName.set(String(user.fullName));
    if (!this.guardianName() && user['fatherHusbandName']) {
      this.guardianName.set(String(user['fatherHusbandName']));
    }
    if (!this.residence() && user['address']) this.residence.set(String(user['address']));
    if (!this.plotNo() && user['khasraNumber']) this.plotNo.set(String(user['khasraNumber']));
  }

  private prefillFarmerDefaultsFromProfile(profile: FarmerFieldProfile | null): void {
    if (!profile) return;
    if (!this.ownerName() && profile.fullName) this.ownerName.set(profile.fullName);
    if (!this.guardianName() && profile.fatherHusbandName) {
      this.guardianName.set(profile.fatherHusbandName);
    }
    if (!this.residence() && profile.address) this.residence.set(profile.address);
    if (!this.plotNo() && profile.khasraNumber) this.plotNo.set(profile.khasraNumber);
  }

  // ---- Drawing & Geofence Actions ----

  startNewFieldDrawing(): void {
    this.resetForm();
    this.isDrawing.set(true);
    this.notification.info('Click on the map to mark your field boundary corners.');
  }

  startDrawingPolygon(): void {
    this.formError.set(null);
    this.draftVertices.set([]);
    this.isDrawing.set(true);
  }

  undoLastVertex(): void {
    this.draftVertices.update((pts) => pts.slice(0, -1));
  }

  finishPolygonDrawing(): void {
    const verts = this.draftVertices();
    if (verts.length < 3) {
      this.notification.warning('Please place at least 3 boundary points on the map.');
      return;
    }
    const closed = [...verts, verts[0]];
    const geom: GeoJsonGeometry = { type: 'Polygon', coordinates: [closed] };
    this.draftGeometry.set(geom);
    this.rawGeoJsonInput.set(JSON.stringify(geom, null, 2));
    this.isDrawing.set(false);
    this.cursorSvgPoint.set(null);

    const calcArea = calculatePolygonAreaHectares(geom);
    if (calcArea > 0 && (!this.areaHectare() || Number(this.areaHectare()) <= 0)) {
      this.areaHectare.set(String(calcArea));
    }
    this.notification.success('Field geofence polygon ready. Review details and save.');
  }

  cancelPolygonDrawing(): void {
    this.isDrawing.set(false);
    this.cursorSvgPoint.set(null);
    if (this.draftVertices().length < 3) {
      this.draftVertices.set([]);
    }
  }

  clearDraftGeofence(): void {
    this.draftVertices.set([]);
    this.draftGeometry.set(null);
    this.rawGeoJsonInput.set('');
    this.isDrawing.set(false);
    this.cursorSvgPoint.set(null);
  }

  applyCalculatedArea(): void {
    const area = this.activeDraftAreaHectares();
    if (area > 0) {
      this.areaHectare.set(String(area));
    }
  }

  useCurrentGpsLocation(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.notification.warning('GPS geolocation is not supported in this browser.');
      return;
    }
    this.isLocatingGps.set(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.isLocatingGps.set(false);
        const lon = Number(pos.coords.longitude.toFixed(6));
        const lat = Number(pos.coords.latitude.toFixed(6));
        this.gpsAnchor.set([lon, lat]);
        if (this.isDrawing()) {
          this.draftVertices.update((pts) => [...pts, [lon, lat]]);
          this.notification.success(`Added GPS vertex (${lat}, ${lon})`);
        } else {
          this.focusedFieldId.set(null);
          this.resetView();
          this.notification.success(`Map centered near GPS (${lat}, ${lon})`);
        }
      },
      (err) => {
        this.isLocatingGps.set(false);
        this.notification.error(err?.message || 'Unable to fetch GPS location.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  onGeoJsonFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        this.applyRawGeoJsonString(text);
      } catch {
        this.notification.error('Unable to read GeoJSON file.');
      }
      input.value = '';
    };
    reader.readAsText(file);
  }

  applyRawGeoJsonString(rawText = this.rawGeoJsonInput()): void {
    const trimmed = rawText.trim();
    if (!trimmed) {
      this.formError.set('Please paste GeoJSON or coordinates first.');
      return;
    }

    try {
      const parsed = JSON.parse(trimmed);
      let geom: GeoJsonGeometry | null = null;

      if (
        Array.isArray(parsed) &&
        parsed.length >= 3 &&
        Array.isArray(parsed[0]) &&
        typeof parsed[0][0] === 'number'
      ) {
        const ring = parsed.map((p: any) => [Number(p[0]), Number(p[1])]);
        const first = ring[0];
        const last = ring[ring.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
          ring.push([first[0], first[1]]);
        }
        geom = { type: 'Polygon', coordinates: [ring] };
      } else {
        const geometries = extractGeometriesFromAnyGeoJson(parsed).filter(
          (g) => g.type === 'Polygon' || g.type === 'MultiPolygon',
        );
        if (geometries.length === 1) {
          geom = geometries[0];
        } else if (geometries.length > 1) {
          geom = {
            type: 'MultiPolygon',
            coordinates: geometries.flatMap((g) =>
              g.type === 'Polygon' ? [g.coordinates] : g.coordinates,
            ),
          };
        }
      }

      if (!geom) {
        this.formError.set('GeoJSON must contain a valid Polygon or MultiPolygon.');
        return;
      }

      this.formError.set(null);
      this.isDrawing.set(false);
      this.draftGeometry.set(geom);
      this.draftVertices.set(this.extractEditableRing(geom));
      this.rawGeoJsonInput.set(JSON.stringify(geom, null, 2));
      this.focusedFieldId.set(null);

      const calcArea = calculatePolygonAreaHectares(geom);
      if (calcArea > 0 && (!this.areaHectare() || Number(this.areaHectare()) <= 0)) {
        this.areaHectare.set(String(calcArea));
      }
      this.notification.success('GeoJSON polygon loaded onto the map.');
    } catch {
      this.formError.set('Invalid JSON format in GeoJSON input.');
    }
  }

  // ---- Form CRUD ----

  selectFieldForEdit(field: VillagerField): void {
    this.editingField.set(field);
    this.selectedFieldId.set(field.id);
    this.formError.set(null);
    this.isDrawing.set(false);
    this.cursorSvgPoint.set(null);

    this.plotNo.set(field.plot_no || '');
    this.khataNo.set(field.khata_no || '');
    this.areaHectare.set(field.area_hectare !== undefined ? String(field.area_hectare) : '');
    this.ownerName.set(field.owner_name || '');
    this.guardianName.set(field.guardian_name || '');
    this.residence.set(field.residence || '');

    const geom = parseGeometry(field.geojson);
    this.draftGeometry.set(geom);
    this.draftVertices.set(this.extractEditableRing(geom));
    this.rawGeoJsonInput.set(geom ? JSON.stringify(geom, null, 2) : '');
  }

  focusFieldOnMap(field: VillagerField): void {
    this.selectedFieldId.set(field.id);
    this.focusedFieldId.set(field.id);
    this.resetView();
  }

  showAllFieldsOnMap(): void {
    this.focusedFieldId.set(null);
    this.resetView();
  }

  resetForm(): void {
    this.editingField.set(null);
    this.selectedFieldId.set(null);
    this.formError.set(null);
    this.isDrawing.set(false);
    this.cursorSvgPoint.set(null);
    this.draftVertices.set([]);
    this.draftGeometry.set(null);
    this.rawGeoJsonInput.set('');
    this.plotNo.set('');
    this.khataNo.set('');
    this.areaHectare.set('');
    this.ownerName.set('');
    this.guardianName.set('');
    this.residence.set('');
    this.prefillFarmerDefaultsFromAuth();
    this.prefillFarmerDefaultsFromProfile(this.farmerProfile());
  }

  saveField(): void {
    this.formError.set(null);

    const plot_no = this.plotNo().trim();
    const khata_no = this.khataNo().trim();
    const area_hectare = Number(this.areaHectare());
    const owner_name = this.ownerName().trim();
    const guardian_name = this.guardianName().trim();
    const residence = this.residence().trim();
    const geojson = this.currentDraftPolygonGeometry();

    if (!plot_no) return this.formError.set('Plot No. (plot_no) is required.');
    if (!khata_no) return this.formError.set('Khata No. (khata_no) is required.');
    if (!Number.isFinite(area_hectare) || area_hectare <= 0) {
      return this.formError.set('Area (area_hectare) must be a positive number.');
    }
    if (!owner_name) return this.formError.set('Owner Name (owner_name) is required.');
    if (!guardian_name) return this.formError.set('Guardian Name (guardian_name) is required.');
    if (!residence) return this.formError.set('Residence is required.');
    if (!geojson) {
      return this.formError.set(
        'Please draw your field geofence polygon on the map or import GeoJSON before saving.',
      );
    }

    const payload: VillagerFieldPayload = {
      plot_no,
      khata_no,
      area_hectare: Number(area_hectare.toFixed(4)),
      owner_name,
      guardian_name,
      residence,
      geojson,
    };

    if (this.isAdminUser() && this.villagerIdForAdmin().trim()) {
      payload.villagerId = this.villagerIdForAdmin().trim();
    }

    const editing = this.editingField();
    this.isSubmitting.set(true);

    const req$ = editing
      ? this.portalService.updateField(editing.id, payload)
      : this.portalService.createField(payload);

    req$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        if (res?.body?.success) {
          const savedField: VillagerField | null = res.body.data || null;
          this.notification.success(
            editing
              ? 'Field details and geofence updated on map!'
              : 'Field geofence saved and displayed on map!',
          );
          this.isDrawing.set(false);
          this.focusedFieldId.set(null);
          if (savedField) {
            this.selectFieldForEdit(savedField);
          }
          this.loadFields();
        } else {
          const msg = res?.error?.message || res?.body?.message || 'Failed to save field geofence';
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const msg = err?.error?.message || 'Failed to save field geofence';
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
  }

  async deleteField(field: VillagerField): Promise<void> {
    const result = await Swal.fire({
      title: `Delete Plot ${field.plot_no}?`,
      text: 'This field geofence polygon will be removed from your map.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, delete field',
    });
    if (!result.isConfirmed) return;

    this.portalService.deleteField(field.id).subscribe({
      next: (res: any) => {
        if (res?.body?.success) {
          this.notification.success('Field geofence removed.');
          if (this.editingField()?.id === field.id) {
            this.resetForm();
          }
          if (this.focusedFieldId() === field.id) {
            this.focusedFieldId.set(null);
          }
          this.loadFields();
        } else {
          this.notification.error(res?.error?.message || 'Unable to delete field');
        }
      },
      error: (err) => {
        this.notification.error(err?.error?.message || 'Unable to delete field');
      },
    });
  }

  // ---- Interactive Map Events ----

  protected zoomIn(): void {
    this.zoom.update((z) => Math.min(8, Number((z * 1.3).toFixed(2))));
  }

  protected zoomOut(): void {
    this.zoom.update((z) => {
      const next = Math.max(1, Number((z / 1.3).toFixed(2)));
      if (next === 1) this.pan.set({ x: 0, y: 0 });
      return next;
    });
  }

  protected resetView(): void {
    this.zoom.set(1);
    this.pan.set({ x: 0, y: 0 });
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY < 0) {
      this.zoomIn();
    } else {
      this.zoomOut();
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.isPanning.set(true);
    this.dragMoved = false;
    this.dragStart = {
      clientX: event.clientX,
      clientY: event.clientY,
      panX: this.pan().x,
      panY: this.pan().y,
    };
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.isPanning() && this.dragStart) {
      const dx = event.clientX - this.dragStart.clientX;
      const dy = event.clientY - this.dragStart.clientY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        this.dragMoved = true;
      }
      this.pan.set({
        x: this.dragStart.panX + dx,
        y: this.dragStart.panY + dy,
      });
    }

    if (this.isDrawing()) {
      const svgPt = this.clientToSvgPoint(event.clientX, event.clientY);
      this.cursorSvgPoint.set(svgPt);
    }

    if (this.hoveredField()) {
      const container = (event.currentTarget as HTMLElement).getBoundingClientRect();
      this.tooltipPos.set({
        x: event.clientX - container.left + 14,
        y: event.clientY - container.top + 14,
      });
    }
  }

  protected onPointerUp(): void {
    this.isPanning.set(false);
    this.dragStart = null;
  }

  protected onStageClick(event: MouseEvent): void {
    if (this.dragMoved || !this.isDrawing()) return;
    const svgPt = this.clientToSvgPoint(event.clientX, event.clientY);
    if (!svgPt) return;

    const [lon, lat] = this.mapProjection().unproject(svgPt.x, svgPt.y);
    this.draftVertices.update((pts) => [...pts, [lon, lat]]);
  }

  protected onFieldEnter(field: VillagerField, event: MouseEvent): void {
    this.hoveredField.set(field);
    const stage = (event.currentTarget as Element).closest('.gp-field-map-stage') as HTMLElement | null;
    if (stage) {
      const rect = stage.getBoundingClientRect();
      this.tooltipPos.set({
        x: event.clientX - rect.left + 14,
        y: event.clientY - rect.top + 14,
      });
    }
  }

  protected onFieldLeave(): void {
    this.hoveredField.set(null);
  }

  protected onFieldPolygonClick(field: VillagerField, event: MouseEvent): void {
    if (this.dragMoved || this.isDrawing()) return;
    event.stopPropagation();
    this.selectFieldForEdit(field);
  }

  private clientToSvgPoint(clientX: number, clientY: number): { x: number; y: number } | null {
    const svgEl = this.mapSvg()?.nativeElement;
    if (!svgEl) return null;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const scale = Math.min(rect.width / VIEWBOX_WIDTH, rect.height / VIEWBOX_HEIGHT);
    const contentW = VIEWBOX_WIDTH * scale;
    const contentH = VIEWBOX_HEIGHT * scale;
    const left = rect.left + (rect.width - contentW) / 2;
    const top = rect.top + (rect.height - contentH) / 2;

    const x = Math.max(0, Math.min(VIEWBOX_WIDTH, (clientX - left) / scale));
    const y = Math.max(0, Math.min(VIEWBOX_HEIGHT, (clientY - top) / scale));
    return { x, y };
  }

  private extractEditableRing(geom: GeoJsonGeometry | null): Array<[number, number]> {
    if (!geom || geom.type !== 'Polygon' || !Array.isArray(geom.coordinates?.[0])) {
      return [];
    }
    const ring = geom.coordinates[0] as Array<[number, number]>;
    if (ring.length <= 1) return [];
    const first = ring[0];
    const last = ring[ring.length - 1];
    const open =
      first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring;
    return open.map(([lon, lat]) => [Number(lon), Number(lat)]);
  }

  protected countGeometryVertices(geom: GeoJsonGeometry | null | undefined): number {
    if (!geom) return 0;
    if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
      const ring = geom.coordinates[0];
      return Math.max(0, ring.length - 1);
    }
    if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
      return geom.coordinates.reduce(
        (sum: number, poly: any) =>
          sum + (Array.isArray(poly?.[0]) ? Math.max(0, poly[0].length - 1) : 0),
        0,
      );
    }
    return 0;
  }
}
