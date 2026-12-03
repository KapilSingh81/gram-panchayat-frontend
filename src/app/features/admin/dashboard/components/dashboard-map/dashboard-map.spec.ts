import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GeoJsonFeature, GeoJsonFeatureCollection } from '../../services/dashboard.service';
import { DashboardMap } from './dashboard-map';

@Component({
  imports: [DashboardMap],
  template: `
    <app-dashboard-map
      [featureCollection]="fc()"
      [activeLevel]="'state'"
      (featureSelect)="selected.set($event)"
      (levelChange)="levelChanged.set($event)"
    />
  `,
})
class TestMapHost {
  fc = signal<GeoJsonFeatureCollection | null>({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'st-1',
        properties: {
          id: 'st-1',
          name: 'Uttarakhand',
          level: 'state',
          villageCount: 25,
          totalPopulation: 12000,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [78.0, 30.0],
              [79.0, 30.0],
              [79.0, 31.0],
              [78.0, 31.0],
              [78.0, 30.0],
            ],
          ],
        },
      },
    ],
  });
  selected = signal<GeoJsonFeature | null>(null);
  levelChanged = signal<string | null>(null);
}

describe('DashboardMap', () => {
  let fixture: ComponentFixture<TestMapHost>;
  let host: TestMapHost;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestMapHost],
    }).compileComponents();

    fixture = TestBed.createComponent(TestMapHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render SVG polygon and emit featureSelect when clicked', () => {
    const pathEl: SVGPathElement = fixture.nativeElement.querySelector('svg path');
    expect(pathEl).toBeTruthy();
    expect(pathEl.getAttribute('d')).toContain('M');

    pathEl.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    expect(host.selected()?.id).toBe('st-1');
  });

  it('should zoom in and reset view using map controls', () => {
    const zoomInBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Zoom in"]',
    );
    const resetBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Reset map view"]',
    );
    const svgEl: SVGElement = fixture.nativeElement.querySelector('svg');

    expect(zoomInBtn).toBeTruthy();
    expect(resetBtn).toBeTruthy();

    zoomInBtn.click();
    fixture.detectChanges();
    expect(svgEl.style.transform).toContain('scale(1.3)');

    resetBtn.click();
    fixture.detectChanges();
    expect(svgEl.style.transform).toContain('scale(1)');
  });
});
