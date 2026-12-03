import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { StateList } from './state-list';

describe('StateList', () => {
  let component: StateList;
  let fixture: ComponentFixture<StateList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StateList],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(StateList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should open map modal when clicking map icon on a state with MultiPolygon geojson', () => {
    component['states'].set([
      {
        id: 'st-1',
        countryId: 'c-1',
        stateName: 'Andhra Pradesh',
        status: true,
        is_deleted: false,
        createdAt: '',
        updatedAt: '',
        geojson: {
          type: 'MultiPolygon',
          coordinates: [
            [
              [
                [84.712, 19.1583],
                [84.7028, 19.1179],
                [84.7615, 19.0791],
                [84.712, 19.1583],
              ],
            ],
          ],
        },
      },
    ]);
    fixture.detectChanges();

    const mapBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="View state on map"]',
    );
    expect(mapBtn).toBeTruthy();
    expect(mapBtn.disabled).toBe(false);

    mapBtn.click();
    fixture.detectChanges();

    const modal = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(modal).toBeTruthy();
    expect(modal.textContent).toContain('Andhra Pradesh');
    expect(modal.querySelector('svg path')).toBeTruthy();
  });
});
