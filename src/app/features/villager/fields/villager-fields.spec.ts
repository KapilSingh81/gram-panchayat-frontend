import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import { VillagerField, VillagerPortalService } from '../services/villager-portal.service';
import { VillagerFields } from './villager-fields';

describe('VillagerFields', () => {
  let fixture: ComponentFixture<VillagerFields>;
  let component: VillagerFields;

  const sampleField: VillagerField = {
    id: '11111111-1111-4111-8111-111111111111',
    villagerId: '22222222-2222-4222-8222-222222222222',
    plot_no: '142/2',
    khata_no: '45',
    area_hectare: 1.75,
    owner_name: 'Ramesh Kumar',
    guardian_name: 'Suresh Kumar',
    residence: 'Ward 3, Rampur Village',
    geojson: {
      type: 'Polygon',
      coordinates: [
        [
          [77.208, 28.613],
          [77.21, 28.613],
          [77.21, 28.615],
          [77.208, 28.615],
          [77.208, 28.613],
        ],
      ],
    },
    isActive: true,
  };

  let mockFields: VillagerField[];
  let portalServiceSpy: {
    getFields: ReturnType<typeof vi.fn>;
    createField: ReturnType<typeof vi.fn>;
    updateField: ReturnType<typeof vi.fn>;
    deleteField: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockFields = [sampleField];

    portalServiceSpy = {
      getFields: vi.fn(() =>
        of({
          body: {
            success: true,
            data: {
              items: mockFields,
              villageBoundary: null,
              farmerProfile: {
                id: '22222222-2222-4222-8222-222222222222',
                fullName: 'Ramesh Kumar',
                fatherHusbandName: 'Suresh Kumar',
                address: 'Ward 3, Rampur Village',
                khasraNumber: '142/2',
              },
            },
          },
        }),
      ),
      createField: vi.fn((payload) => {
        const created: VillagerField = {
          id: '33333333-3333-4333-8333-333333333333',
          villagerId: '22222222-2222-4222-8222-222222222222',
          isActive: true,
          ...payload,
        };
        mockFields = [created, ...mockFields];
        return of({ body: { success: true, data: created } });
      }),
      updateField: vi.fn((id, payload) => {
        const updated: VillagerField = {
          id,
          villagerId: '22222222-2222-4222-8222-222222222222',
          isActive: true,
          ...payload,
        };
        mockFields = mockFields.map((f) => (f.id === id ? updated : f));
        return of({ body: { success: true, data: updated } });
      }),
      deleteField: vi.fn(() => of({ body: { success: true } })),
    };

    await TestBed.configureTestingModule({
      imports: [VillagerFields],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: VillagerPortalService, useValue: portalServiceSpy },
        {
          provide: AuthService,
          useValue: {
            currentUser: () => ({ id: '22222222-2222-4222-8222-222222222222', fullName: 'Ramesh Kumar' }),
            currentUserRole: () => 'Villager',
          },
        },
        {
          provide: NotificationService,
          useValue: {
            success: vi.fn(),
            error: vi.fn(),
            info: vi.fn(),
            warning: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VillagerFields);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render saved field polygon on map and show all field data on hover', () => {
    const el: HTMLElement = fixture.nativeElement;
    const polygonPath = el.querySelector('svg path.cursor-pointer');
    expect(polygonPath).toBeTruthy();

    polygonPath!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, clientX: 120, clientY: 140 }));
    fixture.detectChanges();

    const tooltip = el.querySelector('.gp-field-tooltip');
    expect(tooltip).toBeTruthy();
    expect(tooltip!.textContent).toContain('142/2');
    expect(tooltip!.textContent).toContain('45');
    expect(tooltip!.textContent).toContain('1.75');
    expect(tooltip!.textContent).toContain('Ramesh Kumar');
    expect(tooltip!.textContent).toContain('Suresh Kumar');
    expect(tooltip!.textContent).toContain('Ward 3, Rampur Village');
  });

  it('should create a new field geofence and display it on the map', () => {
    (component as any).plotNo.set('205/1');
    (component as any).khataNo.set('89');
    (component as any).areaHectare.set('2.45');
    (component as any).ownerName.set('Ramesh Kumar');
    (component as any).guardianName.set('Suresh Kumar');
    (component as any).residence.set('Ward 5, Rampur');
    (component as any).applyRawGeoJsonString(
      JSON.stringify({
        type: 'Polygon',
        coordinates: [
          [
            [77.211, 28.614],
            [77.213, 28.614],
            [77.213, 28.616],
            [77.211, 28.616],
            [77.211, 28.614],
          ],
        ],
      }),
    );

    (component as any).saveField();
    fixture.detectChanges();

    expect(portalServiceSpy.createField).toHaveBeenCalledWith(
      expect.objectContaining({
        plot_no: '205/1',
        khata_no: '89',
        area_hectare: 2.45,
        owner_name: 'Ramesh Kumar',
        guardian_name: 'Suresh Kumar',
        residence: 'Ward 5, Rampur',
      }),
    );
    const polygonPaths = fixture.nativeElement.querySelectorAll('svg path.cursor-pointer');
    expect(polygonPaths.length).toBe(2);
  });

  it('should update an existing field geofence and refresh map data', () => {
    component.selectFieldForEdit(sampleField);
    (component as any).plotNo.set('142/2-A');
    (component as any).areaHectare.set('1.9');
    (component as any).saveField();
    fixture.detectChanges();

    expect(portalServiceSpy.updateField).toHaveBeenCalledWith(
      sampleField.id,
      expect.objectContaining({
        plot_no: '142/2-A',
        khata_no: '45',
        area_hectare: 1.9,
      }),
    );
  });
});
