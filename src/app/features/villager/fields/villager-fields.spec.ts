import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import { VillagerField, VillagerPortalService } from '../services/villager-portal.service';
import { VillagerFields } from './villager-fields';

describe('VillagerFields (Leaflet)', () => {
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

  it('should initialize Leaflet map with all 5 requested baseMaps and render field tooltip data', () => {
    const baseMaps = (component as any).baseMaps as Record<string, any>;
    expect(Object.keys(baseMaps)).toEqual([
      'Google Map',
      'Satellite',
      'Hybrid (Sat+Road)',
      'Terrain',
      'OpenStreetMap',
    ]);

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.leaflet-container')).toBeTruthy();
    expect(el.querySelector('.leaflet-control-layers')).toBeTruthy();

    const tooltipHtml = (component as any).buildFieldTooltipHtml(sampleField) as string;
    expect(tooltipHtml).toContain('142/2');
    expect(tooltipHtml).toContain('45');
    expect(tooltipHtml).toContain('1.75');
    expect(tooltipHtml).toContain('Ramesh Kumar');
    expect(tooltipHtml).toContain('Suresh Kumar');
    expect(tooltipHtml).toContain('Ward 3, Rampur Village');

    const fieldsLayerGroup = (component as any).fieldsLayerGroup;
    expect(fieldsLayerGroup.getLayers().length).toBe(1);
  });

  it('should switch base map layers and jump to searched coordinates', async () => {
    component.switchBaseMap('OpenStreetMap');
    expect((component as any).activeBaseMap()).toBe('OpenStreetMap');

    component.switchBaseMap('Terrain');
    expect((component as any).activeBaseMap()).toBe('Terrain');

    (component as any).placeSearchQuery.set('29.2183, 79.5130');
    await component.searchPlace();
    fixture.detectChanges();

    expect((component as any).searchedPin()).toEqual({
      lon: 79.513,
      lat: 29.2183,
      label: '29.21830, 79.51300',
    });
    const map = (component as any).map;
    expect(map.getZoom()).toBe(17);
  });

  it('should create a new field geofence and add it to the Leaflet fields layer', () => {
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
    const fieldsLayerGroup = (component as any).fieldsLayerGroup;
    expect(fieldsLayerGroup.getLayers().length).toBe(2);
  });

  it('should update an existing field geofence', () => {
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
