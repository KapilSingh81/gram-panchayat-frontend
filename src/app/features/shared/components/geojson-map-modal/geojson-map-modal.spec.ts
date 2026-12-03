import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GeoJsonMapModal } from './geojson-map-modal';

@Component({
  imports: [GeoJsonMapModal],
  template: `
    <app-geojson-map-modal
      [isOpen]="isOpen()"
      [title]="'Andhra Pradesh'"
      [entityType]="'state'"
      [geojson]="geojson()"
      (closed)="isOpen.set(false)"
    />
  `,
})
class TestModalHost {
  isOpen = signal<boolean>(true);
  geojson = signal<unknown>({
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [84.712, 19.1583],
          [84.7028, 19.1179],
          [84.7615, 19.0791],
          [84.712, 19.1583],
        ],
        [
          [84.3501, 18.7876],
          [84.3517, 18.7858],
          [84.3533, 18.7899],
          [84.3501, 18.7876],
        ],
      ],
    ],
  });
}

describe('GeoJsonMapModal', () => {
  let fixture: ComponentFixture<TestModalHost>;
  let host: TestModalHost;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestModalHost],
    }).compileComponents();

    fixture = TestBed.createComponent(TestModalHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render MultiPolygon GeoJSON SVG path inside modal', () => {
    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    expect(dialog.textContent).toContain('Andhra Pradesh');
    expect(dialog.textContent).toContain('MultiPolygon');

    const pathEl: SVGPathElement = fixture.nativeElement.querySelector('svg path');
    expect(pathEl).toBeTruthy();
    expect(pathEl.getAttribute('d')).toContain('M');
  });

  it('should emit closed when close button is clicked', () => {
    const closeBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Close map modal"]',
    );
    closeBtn.click();
    fixture.detectChanges();
    expect(host.isOpen()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });
});
