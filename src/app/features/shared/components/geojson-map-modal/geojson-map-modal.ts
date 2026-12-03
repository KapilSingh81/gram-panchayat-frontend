import { CommonModule } from '@angular/common';
import { Component, computed, effect, input, output, signal } from '@angular/core';
import {
  computeBounds,
  createGeoProjector,
  extractGeometriesFromAnyGeoJson,
  geometryToSvg,
} from '../../utils/geojson.utils';

@Component({
  selector: 'app-geojson-map-modal',
  imports: [CommonModule],
  templateUrl: './geojson-map-modal.html',
  styleUrl: './geojson-map-modal.scss',
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class GeoJsonMapModal {
  readonly isOpen = input<boolean>(false);
  readonly title = input<string>('Map Preview');
  readonly subtitle = input<string>('');
  readonly entityType = input<string>('');
  readonly geojson = input<unknown>(null);

  readonly closed = output<void>();

  protected readonly zoom = signal<number>(1);
  protected readonly pan = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  protected readonly isPanning = signal<boolean>(false);

  private dragStart: { clientX: number; clientY: number; panX: number; panY: number } | null = null;

  protected readonly mapTransform = computed(
    () => `translate(${this.pan().x}px, ${this.pan().y}px) scale(${this.zoom()})`,
  );

  protected readonly rendered = computed(() => {
    const raw = this.geojson();
    const geometries = extractGeometriesFromAnyGeoJson(raw);
    const bounds = computeBounds(geometries);

    if (!bounds || geometries.length === 0) {
      return {
        shapes: [] as Array<{ pathData: string; points: Array<{ x: number; y: number }>; isLineOnly: boolean }>,
        bounds: null,
        geometryTypes: '',
      };
    }

    const project = createGeoProjector(bounds, {
      width: 800,
      height: 460,
      padding: 28,
    });

    const shapes = geometries.map((geom) => geometryToSvg(geom, project));
    const geometryTypes = Array.from(new Set(geometries.map((g) => g.type))).join(', ');

    return { shapes, bounds, geometryTypes };
  });

  protected readonly hasGeometry = computed(() => this.rendered().shapes.length > 0);

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.resetView();
      }
    });
  }

  protected onClose(): void {
    this.closed.emit();
  }

  protected onEscape(): void {
    if (this.isOpen()) {
      this.onClose();
    }
  }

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
    if (!this.hasGeometry()) return;
    event.preventDefault();
    if (event.deltaY < 0) {
      this.zoomIn();
    } else {
      this.zoomOut();
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !this.hasGeometry()) return;
    this.isPanning.set(true);
    this.dragStart = {
      clientX: event.clientX,
      clientY: event.clientY,
      panX: this.pan().x,
      panY: this.pan().y,
    };
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.isPanning() || !this.dragStart) return;
    this.pan.set({
      x: this.dragStart.panX + (event.clientX - this.dragStart.clientX),
      y: this.dragStart.panY + (event.clientY - this.dragStart.clientY),
    });
  }

  protected onPointerUp(): void {
    this.isPanning.set(false);
    this.dragStart = null;
  }
}
