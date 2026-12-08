import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import * as L from 'leaflet';
import Swal from 'sweetalert2';
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import {
  calculatePolygonAreaHectares,
  computeBounds,
  extractGeometriesFromAnyGeoJson,
  GeoJsonGeometry,
  isLonLatBounds,
  parseGeometry,
} from '../../shared/utils/geojson.utils';
import {
  FarmerFieldProfile,
  VillageBoundaryContext,
  VillagerField,
  VillagerFieldPayload,
  VillagerPortalService,
} from '../services/villager-portal.service';

interface PlaceSearchResult {
  display_name: string;
  lat: string;
  lon: string;
  boundingbox?: [string, string, string, string];
}

const DEFAULT_INDIA_CENTER: L.LatLngExpression = [22.5937, 78.9629];
const DEFAULT_INDIA_ZOOM = 5;
const FIELD_COLOR_PALETTE = ['#10b981', '#14b8a6', '#84cc16', '#0ea5e9', '#f59e0b'];

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Component({
  selector: 'app-villager-fields',
  imports: [CommonModule, RouterLink],
  templateUrl: './villager-fields.html',
  styleUrl: './villager-fields.scss',
})
export class VillagerFields implements OnInit, AfterViewInit, OnDestroy {
  private readonly portalService = inject(VillagerPortalService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  private readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer');

  private map: L.Map | null = null;
  private villageLayerGroup: L.LayerGroup | null = null;
  private fieldsLayerGroup: L.LayerGroup | null = null;
  private draftLayerGroup: L.LayerGroup | null = null;
  private markersLayerGroup: L.LayerGroup | null = null;
  private rubberBandLine: L.Polyline | null = null;
  private hasInitialFit = false;

  protected baseMaps: Record<string, L.TileLayer> = {};
  protected readonly activeBaseMap = signal<string>('Hybrid (Sat+Road)');
  protected readonly baseMapNames = [
    'Google Map',
    'Satellite',
    'Hybrid (Sat+Road)',
    'Terrain',
    'OpenStreetMap',
  ] as const;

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

  // Place search
  protected readonly placeSearchQuery = signal<string>('');
  protected readonly placeResults = signal<PlaceSearchResult[]>([]);
  protected readonly isSearchingPlace = signal<boolean>(false);
  protected readonly placeSearchError = signal<string | null>(null);
  protected readonly searchedPin = signal<{ lon: number; lat: number; label: string } | null>(null);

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

  protected readonly currentDraftPolygonGeometry = computed<GeoJsonGeometry | null>(() => {
    const verts = this.draftVertices();
    if (verts.length >= 3) {
      const closed = [...verts, verts[0]];
      return { type: 'Polygon', coordinates: [closed] };
    }
    return this.draftGeometry();
  });

  protected readonly activeDraftAreaHectares = computed(() => {
    const geom = this.currentDraftPolygonGeometry();
    if (!geom) return 0;
    return calculatePolygonAreaHectares(geom);
  });

  protected readonly draftVertexCount = computed(() => {
    const verts = this.draftVertices();
    if (verts.length > 0) return verts.length;
    return this.countGeometryVertices(this.draftGeometry());
  });

  constructor() {
    effect(() => {
      this.fields();
      this.selectedFieldId();
      this.editingField();
      this.villageBoundary();
      this.renderSavedLayers();
    });

    effect(() => {
      this.draftVertices();
      this.draftGeometry();
      this.isDrawing();
      this.renderDraftLayer();
    });

    effect(() => {
      this.gpsAnchor();
      this.searchedPin();
      this.renderMarkerPins();
    });
  }

  ngOnInit(): void {
    this.prefillFarmerDefaultsFromAuth();
    this.loadFields();
  }

  ngAfterViewInit(): void {
    this.initLeafletMap();
    this.renderSavedLayers();
    this.renderDraftLayer();
    this.renderMarkerPins();
  }

  ngOnDestroy(): void {
    this.map?.remove();
    this.map = null;
  }

  private initLeafletMap(): void {
    const el = this.mapContainer()?.nativeElement;
    if (!el || this.map) return;

    const googleHybrid = L.tileLayer('https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      maxZoom: 21,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
    });

    this.baseMaps = {
      'Google Map': L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      }),
      Satellite: L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      }),
      'Hybrid (Sat+Road)': googleHybrid,
      Terrain: L.tileLayer('https://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        maxNativeZoom: 15,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      }),
      OpenStreetMap: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }),
    };

    this.map = L.map(el, {
      center: DEFAULT_INDIA_CENTER,
      zoom: DEFAULT_INDIA_ZOOM,
      layers: [googleHybrid],
      maxZoom: 21,
    });

    L.control.layers(this.baseMaps, undefined, { position: 'topright' }).addTo(this.map);

    this.map.on('baselayerchange', (e: L.LayersControlEvent) => {
      this.activeBaseMap.set(e.name);
    });

    this.villageLayerGroup = L.layerGroup().addTo(this.map);
    this.fieldsLayerGroup = L.layerGroup().addTo(this.map);
    this.draftLayerGroup = L.layerGroup().addTo(this.map);
    this.markersLayerGroup = L.layerGroup().addTo(this.map);

    this.map.on('click', (e: L.LeafletMouseEvent) => {
      if (!this.isDrawing()) return;
      const lon = Number(e.latlng.lng.toFixed(6));
      const lat = Number(e.latlng.lat.toFixed(6));
      this.draftVertices.update((pts) => [...pts, [lon, lat]]);
    });

    this.map.on('mousemove', (e: L.LeafletMouseEvent) => {
      if (!this.isDrawing() || !this.draftLayerGroup) return;
      const verts = this.draftVertices();
      if (verts.length === 0) {
        if (this.rubberBandLine) {
          this.draftLayerGroup.removeLayer(this.rubberBandLine);
          this.rubberBandLine = null;
        }
        return;
      }
      const last = verts[verts.length - 1];
      const latLngs: L.LatLngExpression[] = [
        [last[1], last[0]],
        [e.latlng.lat, e.latlng.lng],
      ];
      if (!this.rubberBandLine) {
        this.rubberBandLine = L.polyline(latLngs, {
          color: '#fb923c',
          weight: 2,
          dashArray: '5 5',
          interactive: false,
        }).addTo(this.draftLayerGroup);
      } else {
        this.rubberBandLine.setLatLngs(latLngs);
      }
    });

    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  switchBaseMap(name: string): void {
    const nextLayer = this.baseMaps[name];
    if (!this.map || !nextLayer) return;

    Object.values(this.baseMaps).forEach((layer) => {
      if (this.map!.hasLayer(layer) && layer !== nextLayer) {
        this.map!.removeLayer(layer);
      }
    });
    if (!this.map.hasLayer(nextLayer)) {
      nextLayer.addTo(this.map);
    }
    this.activeBaseMap.set(name);
  }

  private renderSavedLayers(): void {
    if (!this.map || !this.villageLayerGroup || !this.fieldsLayerGroup) return;

    this.villageLayerGroup.clearLayers();
    this.fieldsLayerGroup.clearLayers();

    const vbGeom = this.villageBoundary()?.geometry
      ? parseGeometry(this.villageBoundary()?.geometry)
      : null;
    const vbBounds = vbGeom ? computeBounds([vbGeom]) : null;
    if (vbGeom && isLonLatBounds(vbBounds)) {
      L.geoJSON(
        { type: 'Feature', properties: {}, geometry: vbGeom } as any,
        {
          style: {
            color: '#1d4ed8',
            weight: 2.2,
            dashArray: '6 4',
            fillColor: '#3b82f6',
            fillOpacity: 0.06,
          },
          interactive: false,
        },
      ).addTo(this.villageLayerGroup);
    }

    this.fields().forEach((field, idx) => {
      const geom = parseGeometry(field.geojson);
      const gBounds = geom ? computeBounds([geom]) : null;
      if (!geom || !isLonLatBounds(gBounds)) return;

      const isSelected =
        this.selectedFieldId() === field.id || this.editingField()?.id === field.id;
      const baseColor = FIELD_COLOR_PALETTE[idx % FIELD_COLOR_PALETTE.length];

      const geoLayer = L.geoJSON(
        { type: 'Feature', properties: { id: field.id }, geometry: geom } as any,
        {
          style: {
            color: isSelected ? '#ea580c' : '#0f5132',
            weight: isSelected ? 3 : 2,
            fillColor: isSelected ? '#f97316' : baseColor,
            fillOpacity: isSelected ? 0.42 : 0.36,
          },
        },
      );

      geoLayer.eachLayer((subLayer) => {
        subLayer.bindTooltip(this.buildFieldTooltipHtml(field), {
          sticky: true,
          direction: 'top',
          opacity: 0.98,
          className: 'gp-leaflet-field-tooltip',
        });

        subLayer.on('mouseover', () => {
          if ('setStyle' in subLayer && typeof (subLayer as any).setStyle === 'function') {
            (subLayer as any).setStyle({ color: '#f97316', weight: 3.2, fillOpacity: 0.5 });
          }
        });
        subLayer.on('mouseout', () => {
          if ('setStyle' in subLayer && typeof (subLayer as any).setStyle === 'function') {
            (subLayer as any).setStyle({
              color: isSelected ? '#ea580c' : '#0f5132',
              weight: isSelected ? 3 : 2,
              fillOpacity: isSelected ? 0.42 : 0.36,
            });
          }
        });
        subLayer.on('click', (ev: L.LeafletMouseEvent) => {
          if (this.isDrawing()) return;
          L.DomEvent.stopPropagation(ev);
          this.selectFieldForEdit(field);
        });
      });

      geoLayer.addTo(this.fieldsLayerGroup!);
    });
  }

  private buildFieldTooltipHtml(field: VillagerField): string {
    return `
      <div class="gp-lf-tip-wrap">
        <div class="gp-lf-tip-head">
          <span>Plot No: ${escapeHtml(field.plot_no)}</span>
          <span class="gp-lf-tip-area">${Number(field.area_hectare || 0)} ha</span>
        </div>
        <div class="gp-lf-tip-body">
          <div><span>Khata No:</span> <strong>${escapeHtml(field.khata_no)}</strong></div>
          <div><span>Area (Hectare):</span> <strong>${Number(field.area_hectare || 0)} ha</strong></div>
          <div><span>Owner Name:</span> <strong>${escapeHtml(field.owner_name)}</strong></div>
          <div><span>Guardian Name:</span> <strong>${escapeHtml(field.guardian_name)}</strong></div>
          <div><span>Residence:</span> <strong>${escapeHtml(field.residence)}</strong></div>
        </div>
      </div>
    `;
  }

  private renderDraftLayer(): void {
    if (!this.map || !this.draftLayerGroup) return;
    this.draftLayerGroup.clearLayers();
    this.rubberBandLine = null;

    const verts = this.draftVertices();
    const geom = this.draftGeometry();

    if (verts.length >= 3) {
      L.polygon(
        verts.map(([lon, lat]) => [lat, lon] as L.LatLngTuple),
        {
          color: '#f97316',
          weight: 2.6,
          dashArray: '5 3',
          fillColor: '#f97316',
          fillOpacity: 0.28,
          interactive: false,
        },
      ).addTo(this.draftLayerGroup);
    } else if (verts.length === 2) {
      L.polyline(
        verts.map(([lon, lat]) => [lat, lon] as L.LatLngTuple),
        {
          color: '#f97316',
          weight: 2.5,
          dashArray: '5 3',
          interactive: false,
        },
      ).addTo(this.draftLayerGroup);
    } else if (geom && verts.length === 0) {
      const gBounds = computeBounds([geom]);
      if (isLonLatBounds(gBounds)) {
        L.geoJSON(
          { type: 'Feature', properties: {}, geometry: geom } as any,
          {
            style: {
              color: '#f97316',
              weight: 2.6,
              dashArray: '5 3',
              fillColor: '#f97316',
              fillOpacity: 0.25,
            },
            interactive: false,
          },
        ).addTo(this.draftLayerGroup);
      }
    }

    verts.forEach(([lon, lat], index) => {
      L.circleMarker([lat, lon], {
        radius: index === 0 ? 6.5 : 5,
        color: '#ffffff',
        weight: 2,
        fillColor: index === 0 ? '#15803d' : '#f97316',
        fillOpacity: 1,
        interactive: false,
      }).addTo(this.draftLayerGroup!);
    });
  }

  private renderMarkerPins(): void {
    if (!this.map || !this.markersLayerGroup) return;
    this.markersLayerGroup.clearLayers();

    const pin = this.searchedPin();
    if (pin) {
      L.circleMarker([pin.lat, pin.lon], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#dc2626',
        fillOpacity: 1,
      })
        .bindTooltip(escapeHtml(pin.label), { direction: 'top' })
        .addTo(this.markersLayerGroup);
    }

    const gps = this.gpsAnchor();
    if (gps) {
      L.circleMarker([gps[1], gps[0]], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#0284c7',
        fillOpacity: 1,
      })
        .bindTooltip('My GPS Location', { direction: 'top' })
        .addTo(this.markersLayerGroup);
    }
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
          if (!this.hasInitialFit) {
            this.hasInitialFit = true;
            this.fitAllFieldsOrVillage();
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

  // ---- Place / Village Search ----

  async searchPlace(event?: Event): Promise<void> {
    event?.preventDefault();
    const q = this.placeSearchQuery().trim();
    this.placeSearchError.set(null);
    this.placeResults.set([]);
    if (!q) return;

    const coordMatch = q.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (coordMatch) {
      const lat = Number(coordMatch[1]);
      const lon = Number(coordMatch[2]);
      if (lat >= -85 && lat <= 85 && lon >= -180 && lon <= 180) {
        this.searchedPin.set({ lon, lat, label: `${lat.toFixed(5)}, ${lon.toFixed(5)}` });
        this.map?.setView([lat, lon], 17);
        return;
      }
    }

    this.isSearchingPlace.set(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=in&q=${encodeURIComponent(q)}`;
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('Search service unavailable');
      const items = (await response.json()) as PlaceSearchResult[];
      this.placeResults.set(Array.isArray(items) ? items : []);
      if (!Array.isArray(items) || items.length === 0) {
        this.placeSearchError.set(
          'No matching village or place found. Try district/tehsil name or lat, lon.',
        );
      }
    } catch {
      this.placeSearchError.set('Could not fetch place results. Try entering lat, lon or click My GPS.');
    } finally {
      this.isSearchingPlace.set(false);
    }
  }

  selectPlaceResult(item: PlaceSearchResult): void {
    const lon = Number(item.lon);
    const lat = Number(item.lat);
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;

    this.placeResults.set([]);
    this.placeSearchError.set(null);
    this.searchedPin.set({ lon, lat, label: item.display_name.split(',')[0] || item.display_name });

    if (item.boundingbox && item.boundingbox.length === 4 && this.map) {
      const south = Number(item.boundingbox[0]);
      const north = Number(item.boundingbox[1]);
      const west = Number(item.boundingbox[2]);
      const east = Number(item.boundingbox[3]);
      if ([south, north, west, east].every(Number.isFinite)) {
        this.map.fitBounds(
          [
            [south, west],
            [north, east],
          ],
          { maxZoom: 17, padding: [24, 24] },
        );
        return;
      }
    }

    this.map?.setView([lat, lon], 17);
  }

  // ---- Drawing & Geofence Actions ----

  startNewFieldDrawing(): void {
    this.resetForm();
    const zoom = this.map?.getZoom() ?? DEFAULT_INDIA_ZOOM;
    if (zoom < 14) {
      this.notification.info(
        'Tip: Search your village/place or click My GPS to zoom to your field, then click corners on the map.',
      );
    } else {
      this.notification.info('Click on the map to mark your field boundary corners.');
    }
    this.isDrawing.set(true);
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

    const calcArea = calculatePolygonAreaHectares(geom);
    if (calcArea > 0 && (!this.areaHectare() || Number(this.areaHectare()) <= 0)) {
      this.areaHectare.set(String(calcArea));
    }
    this.notification.success('Field geofence polygon ready. Review details and save.');
  }

  cancelPolygonDrawing(): void {
    this.isDrawing.set(false);
    if (this.draftVertices().length < 3) {
      this.draftVertices.set([]);
    }
  }

  clearDraftGeofence(): void {
    this.draftVertices.set([]);
    this.draftGeometry.set(null);
    this.rawGeoJsonInput.set('');
    this.isDrawing.set(false);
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
        this.map?.setView([lat, lon], 18);
        if (this.isDrawing()) {
          this.draftVertices.update((pts) => [...pts, [lon, lat]]);
          this.notification.success(`Added GPS vertex (${lat}, ${lon})`);
        } else {
          this.focusedFieldId.set(null);
          this.notification.success(`Map centered at your GPS location (${lat}, ${lon})`);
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

      const bounds = computeBounds([geom]);
      if (!isLonLatBounds(bounds)) {
        this.formError.set(
          'GeoJSON coordinates must be valid longitude (-180..180) and latitude (-90..90).',
        );
        return;
      }

      this.formError.set(null);
      this.isDrawing.set(false);
      this.draftGeometry.set(geom);
      this.draftVertices.set(this.extractEditableRing(geom));
      this.rawGeoJsonInput.set(JSON.stringify(geom, null, 2));
      this.focusedFieldId.set(null);

      if (bounds && this.map) {
        this.map.fitBounds(
          [
            [bounds.minY, bounds.minX],
            [bounds.maxY, bounds.maxX],
          ],
          { maxZoom: 18, padding: [36, 36] },
        );
      }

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
    const geom = parseGeometry(field.geojson);
    const bounds = geom ? computeBounds([geom]) : null;
    if (bounds && isLonLatBounds(bounds) && this.map) {
      this.map.fitBounds(
        [
          [bounds.minY, bounds.minX],
          [bounds.maxY, bounds.maxX],
        ],
        { maxZoom: 19, padding: [40, 40] },
      );
    }
  }

  fitAllFieldsOrVillage(): void {
    this.focusedFieldId.set(null);
    if (!this.map) return;

    const geometries: GeoJsonGeometry[] = [];
    for (const f of this.fields()) {
      const g = parseGeometry(f.geojson);
      const b = g ? computeBounds([g]) : null;
      if (g && isLonLatBounds(b)) geometries.push(g);
    }
    const vb = this.villageBoundary()?.geometry
      ? parseGeometry(this.villageBoundary()?.geometry)
      : null;
    const vbBounds = vb ? computeBounds([vb]) : null;
    if (vb && isLonLatBounds(vbBounds)) geometries.push(vb);

    const bounds = computeBounds(geometries);
    if (bounds && isLonLatBounds(bounds)) {
      this.map.fitBounds(
        [
          [bounds.minY, bounds.minX],
          [bounds.maxY, bounds.maxX],
        ],
        { maxZoom: 18, padding: [36, 36] },
      );
    } else {
      this.map.setView(DEFAULT_INDIA_CENTER, DEFAULT_INDIA_ZOOM);
    }
  }

  resetForm(): void {
    this.editingField.set(null);
    this.selectedFieldId.set(null);
    this.formError.set(null);
    this.isDrawing.set(false);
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
