import { CommonModule } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import {
  computeBounds,
  computeGeometryCentroid,
  createGeoProjector,
  GeoJsonGeometry,
  geometryToSvg,
  parseGeometry,
} from '../../../../shared/utils/geojson.utils';
import {
  DashboardLevel,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
} from '../../services/dashboard.service';

interface ProjectedFeature {
  id: string;
  feature: GeoJsonFeature;
  pathData: string;
  points: Array<{ x: number; y: number }>;
  centroid: { x: number; y: number } | null;
  fillColor: string;
  isLineOnly: boolean;
}

const CHOROPLETH_PALETTE = ['#a7f3d0', '#6ee7b7', '#34d399', '#10b981', '#15803d'];
const VIEWBOX_WIDTH = 800;
const VIEWBOX_HEIGHT = 480;
const PADDING = 28;

@Component({
  selector: 'app-dashboard-map',
  imports: [CommonModule],
  templateUrl: './dashboard-map.html',
  styleUrl: './dashboard-map.scss',
})
export class DashboardMap {
  readonly featureCollection = input<GeoJsonFeatureCollection | null>(null);
  readonly selectedBoundary = input<GeoJsonFeature | null>(null);
  readonly activeLevel = input<DashboardLevel>('state');
  readonly selectedLevelOverride = input<DashboardLevel | 'auto'>('auto');
  readonly isLoading = input<boolean>(false);
  readonly geoCoverageLabel = input<string>('');

  readonly featureSelect = output<GeoJsonFeature>();
  readonly levelChange = output<DashboardLevel | 'auto'>();

  protected readonly levelTabs: Array<{ value: DashboardLevel | 'auto'; label: string }> = [
    { value: 'auto', label: 'Auto' },
    { value: 'state', label: 'States' },
    { value: 'district', label: 'Districts' },
    { value: 'subDistrict', label: 'Sub-Districts' },
    { value: 'block', label: 'Blocks' },
    { value: 'village', label: 'Villages' },
  ];

  protected readonly hoveredFeature = signal<GeoJsonFeature | null>(null);
  protected readonly tooltipPos = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  protected readonly zoom = signal<number>(1);
  protected readonly pan = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  protected readonly isPanning = signal<boolean>(false);

  private dragStart: { clientX: number; clientY: number; panX: number; panY: number } | null = null;
  private dragMoved = false;

  protected readonly mapTransform = computed(
    () => `translate(${this.pan().x}px, ${this.pan().y}px) scale(${this.zoom()})`,
  );

  protected readonly projectedData = computed(() => {
    const fc = this.featureCollection();
    const boundary = this.selectedBoundary();
    const features = fc?.features ?? [];

    const parsedGeometries: Array<{ feature: GeoJsonFeature; geometry: GeoJsonGeometry }> = [];
    for (const f of features) {
      const geom = parseGeometry(f.geometry);
      if (geom) parsedGeometries.push({ feature: f, geometry: geom });
    }

    const parsedBoundary = boundary ? parseGeometry(boundary.geometry) : null;
    const geometriesForBounds = parsedGeometries.map((item) => item.geometry);
    if (parsedBoundary) geometriesForBounds.push(parsedBoundary);

    const bounds = computeBounds(geometriesForBounds);
    if (!bounds) {
      return {
        items: [] as ProjectedFeature[],
        boundaryPath: '',
        maxMetric: 0,
      };
    }

    const project = createGeoProjector(bounds, {
      width: VIEWBOX_WIDTH,
      height: VIEWBOX_HEIGHT,
      padding: PADDING,
    });

    const metrics = parsedGeometries.map(({ feature }) => {
      const pop = Number(feature.properties?.totalPopulation || 0);
      return pop > 0 ? pop : Number(feature.properties?.villageCount || 0);
    });
    const maxMetric = Math.max(0, ...metrics);

    const items: ProjectedFeature[] = parsedGeometries.map(({ feature, geometry }, idx) => {
      const { pathData, points, isLineOnly } = geometryToSvg(geometry, project);
      const metric = metrics[idx];
      const fillColor = this.pickColor(metric, maxMetric);
      const centroid = computeGeometryCentroid(points, geometry, project);

      return {
        id: feature.id || feature.properties?.id || String(idx),
        feature,
        pathData,
        points,
        centroid,
        fillColor,
        isLineOnly,
      };
    });

    const boundaryPath = parsedBoundary ? geometryToSvg(parsedBoundary, project).pathData : '';

    return { items, boundaryPath, maxMetric };
  });

  protected readonly hasFeatures = computed(() => this.projectedData().items.length > 0);

  protected onLayerSelect(level: DashboardLevel | 'auto'): void {
    this.resetView();
    this.levelChange.emit(level);
  }

  protected zoomIn(): void {
    this.zoom.update((z) => Math.min(6, Number((z * 1.3).toFixed(2))));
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
    if (!this.hasFeatures()) return;
    event.preventDefault();
    if (event.deltaY < 0) {
      this.zoomIn();
    } else {
      this.zoomOut();
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !this.hasFeatures()) return;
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

    if (this.hoveredFeature()) {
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

  protected onFeatureEnter(feature: GeoJsonFeature, event: MouseEvent): void {
    this.hoveredFeature.set(feature);
    const svgWrap = (event.currentTarget as Element).closest('.gp-map-stage') as HTMLElement | null;
    if (svgWrap) {
      const rect = svgWrap.getBoundingClientRect();
      this.tooltipPos.set({
        x: event.clientX - rect.left + 14,
        y: event.clientY - rect.top + 14,
      });
    }
  }

  protected onFeatureLeave(): void {
    this.hoveredFeature.set(null);
  }

  protected onFeatureClick(feature: GeoJsonFeature): void {
    if (this.dragMoved) return;
    this.featureSelect.emit(feature);
  }

  protected formatLevelLabel(level?: string | null): string {
    if (!level) return '';
    if (level === 'subDistrict' || level === 'sub-district' || level === 'sub_district') {
      return 'Sub-District';
    }
    return level.charAt(0).toUpperCase() + level.slice(1);
  }

  protected getFeatureCode(props: any): string {
    if (!props || typeof props !== 'object') return '';
    return String(
      props.state_code ??
        props.stateCode ??
        props.district_code ??
        props.districtCode ??
        props.sub_district_code ??
        props.subDistrictCode ??
        props.block_code ??
        props.blockCode ??
        props.village_code ??
        props.villageCode ??
        props.code ??
        '',
    ).trim();
  }

  private pickColor(value: number, max: number): string {
    if (max <= 0 || value <= 0) return CHOROPLETH_PALETTE[0];
    const ratio = value / max;
    if (ratio >= 0.8) return CHOROPLETH_PALETTE[4];
    if (ratio >= 0.55) return CHOROPLETH_PALETTE[3];
    if (ratio >= 0.3) return CHOROPLETH_PALETTE[2];
    if (ratio >= 0.1) return CHOROPLETH_PALETTE[1];
    return CHOROPLETH_PALETTE[0];
  }
}
