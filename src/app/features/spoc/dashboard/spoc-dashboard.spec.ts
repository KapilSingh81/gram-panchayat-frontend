import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { SpocDashboardData, SpocService } from '../services/spoc.service';
import { SpocDashboard } from './spoc-dashboard';

const MOCK_SPOC_DASHBOARD: SpocDashboardData = {
  assignedVillages: [
    { id: 'v-1', name: 'Rampur', village_code: 'V001', gramPanchayatId: 'gp-1', blockId: 'b-1' },
    { id: 'v-2', name: 'Sitapur', village_code: 'V002', gramPanchayatId: 'gp-1', blockId: 'b-1' },
  ],
  filters: { villageId: null, categoryId: null, fromDate: null, toDate: null },
  summary: {
    total: 12,
    pending: 5,
    completed: 5,
    cancelled: 2,
    totalVillagers: 48,
    assignedVillagesCount: 2,
  },
  serviceChart: [
    { categoryId: 'cat-1', serviceName: 'Handpump Repair', open: 3, close: 4, cancel: 1, total: 8 },
    { categoryId: 'cat-2', serviceName: 'Street Light', open: 2, close: 1, cancel: 1, total: 4 },
  ],
  latestServices: [
    {
      id: 'iss-1',
      issueNumber: 'ISS-2026-0001',
      remarks: 'Handpump repair near ward 3',
      status: 'PENDING',
      createdAt: '2026-12-04T10:00:00Z',
      category: { id: 'cat-1', category_name: 'Handpump Repair' },
      villager: { id: 'vil-1', fullName: 'Mohan Lal', villagerCode: 'S1D1-0001' },
      village: { id: 'v-1', name: 'Rampur' },
    },
  ],
};

describe('SpocDashboard', () => {
  let component: SpocDashboard;
  let fixture: ComponentFixture<SpocDashboard>;
  let spocServiceSpy: {
    getSpocDashboard: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    spocServiceSpy = {
      getSpocDashboard: vi.fn(() => of({ body: { success: true, data: MOCK_SPOC_DASHBOARD } })),
    };

    await TestBed.configureTestingModule({
      imports: [SpocDashboard],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: SpocService, useValue: spocServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpocDashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should render KPI cards, service chart summary, and latest 5 services', () => {
    expect(component).toBeTruthy();
    expect(spocServiceSpy.getSpocDashboard).toHaveBeenCalled();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Total Service Requests');
    expect(text).toContain('12');
    expect(text).toContain('Handpump Repair');
    expect(text).toContain('Street Light');
    expect(text).toContain('ISS-2026-0001');
    expect(text).toContain('Mohan Lal');
    expect(text).toContain('Rampur');
  });

  it('should reload dashboard when village or category filter changes', () => {
    component.onVillageChange('v-1');
    expect(spocServiceSpy.getSpocDashboard).toHaveBeenCalledWith(
      expect.objectContaining({ villageId: 'v-1' }),
    );

    component.onCategoryChange('cat-2');
    expect(spocServiceSpy.getSpocDashboard).toHaveBeenCalledWith(
      expect.objectContaining({ villageId: 'v-1', categoryId: 'cat-2' }),
    );

    component.clearFilters();
    expect(spocServiceSpy.getSpocDashboard).toHaveBeenLastCalledWith({
      villageId: undefined,
      categoryId: undefined,
      fromDate: undefined,
      toDate: undefined,
    });
  });
});
