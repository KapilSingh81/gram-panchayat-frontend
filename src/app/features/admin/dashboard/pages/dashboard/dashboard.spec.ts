import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../shared/services/common-services/common-service';
import { DashboardOverviewData, DashboardService } from '../../services/dashboard.service';
import { Dashboard } from './dashboard';

const MOCK_OVERVIEW: DashboardOverviewData = {
  filters: {
    countryId: null,
    stateId: null,
    districtId: null,
    subDistrictId: null,
    blockId: null,
    gramPanchayatId: null,
    villageId: null,
    activeLevel: 'state',
    breadcrumb: {
      state: null,
      district: null,
      subDistrict: null,
      block: null,
      gramPanchayat: null,
      village: null,
    },
  },
  summary: {
    countries: 1,
    states: 2,
    districts: 10,
    subDistricts: 20,
    blocks: 35,
    gramPanchayats: 120,
    villages: 450,
    geoCoverage: {
      statesWithGeojson: 2,
      districtsWithGeojson: 8,
      subDistrictsWithGeojson: 15,
      blocksWithGeojson: 20,
      villagesWithGeojson: 100,
    },
  },
  users: {
    total: 52,
    active: 48,
    inactive: 4,
    byRole: { admin: 2, spoc: 10, stakeholder: 5, villager: 35 },
    spocByType: { SINGLE: 6, MULTIPLE: 4 },
    villagersByGender: { MALE: 20, FEMALE: 14, OTHER: 1 },
    villagersByCategory: [{ category: 'General', count: 20 }],
  },
  villageStats: {
    totalMalePopulation: 15000,
    totalFemalePopulation: 14500,
    totalPopulation: 29500,
    totalArea: 124.5,
    totalHospital: 12,
    totalSchool: 40,
    primarySchool: 28,
    secondarySchool: 12,
    totalRoads: 65,
    totalShops: 90,
    topCrops: [{ name: 'Wheat', villageCount: 30 }],
    topDiseases: [{ name: 'Flu', villageCount: 5 }],
  },
  breakdown: [
    {
      id: 'st-1',
      name: 'Uttarakhand',
      state_code: '05',
      districtCount: 5,
      subDistrictCount: 12,
      blockCount: 20,
      villageCount: 250,
      totalPopulation: 18000,
      hasGeojson: true,
    },
  ],
  recentUsers: [
    {
      id: 'u-1',
      fullName: 'Ramesh Negi',
      username: 'ramesh_spoc',
      status: true,
      role: { id: 'r-1', name: 'spoc' },
      state: { id: 'st-1', stateName: 'Uttarakhand' },
    },
  ],
  map: {
    activeLevel: 'state',
    selectedBoundary: null,
    featureCollection: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'st-1',
          properties: {
            id: 'st-1',
            name: 'Uttarakhand',
            level: 'state',
            villageCount: 250,
            totalPopulation: 18000,
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [78, 30],
                [79, 30],
                [79, 31],
                [78, 31],
                [78, 30],
              ],
            ],
          },
        },
      ],
    },
  },
};

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let dashboardServiceSpy: {
    getOverview: ReturnType<typeof vi.fn>;
    getMap: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    dashboardServiceSpy = {
      getOverview: vi.fn(() => of({ body: { success: true, data: MOCK_OVERVIEW } })),
      getMap: vi.fn(() =>
        of({
          body: {
            success: true,
            data: {
              level: 'district',
              count: 0,
              featureCollection: { type: 'FeatureCollection', features: [] },
            },
          },
        }),
      ),
    };

    const commonServiceStub = {
      getStateDropdown: () =>
        of({ body: { success: true, data: [{ id: 'st-1', stateName: 'Uttarakhand' }] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [] } }),
      getSubDistrictDropdown: () => of({ body: { success: true, data: [] } }),
      getBlockDropdown: () => of({ body: { success: true, data: [] } }),
      getGramPanchayatDropdown: () => of({ body: { success: true, data: [] } }),
      getVillageDropdown: () => of({ body: { success: true, data: [] } }),
    };

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideHttpClient(),
        provideToastr(),
        { provide: DashboardService, useValue: dashboardServiceSpy },
        { provide: CommonService, useValue: commonServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and render overview summary metrics', () => {
    expect(component).toBeTruthy();
    expect(dashboardServiceSpy.getOverview).toHaveBeenCalled();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Uttarakhand');
    expect(text).toContain('05');
    expect(text).toContain('450');
    expect(text).toContain('Ramesh Negi');
  });

  it('should reload overview when drilling down into state/sub-district and load map layer when switched', () => {
    component.onStateChange('st-1');
    expect(dashboardServiceSpy.getOverview).toHaveBeenCalledWith(
      expect.objectContaining({ stateId: 'st-1', includeMap: true }),
    );

    component.onSubDistrictChange('sd-1');
    expect(dashboardServiceSpy.getOverview).toHaveBeenCalledWith(
      expect.objectContaining({ subDistrictId: 'sd-1', includeMap: true }),
    );

    component.onMapLevelChange('district');
    expect(dashboardServiceSpy.getMap).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'district', stateId: 'st-1', subDistrictId: 'sd-1' }),
    );
  });
});
