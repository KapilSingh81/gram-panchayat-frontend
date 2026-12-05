import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BsModalService } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { SpocService } from '../services/spoc.service';
import { SpocServiceIssues } from './spoc-service-issues';

describe('SpocServiceIssues', () => {
  let component: SpocServiceIssues;
  let fixture: ComponentFixture<SpocServiceIssues>;
  let spocServiceSpy: {
    getSpocDashboard: ReturnType<typeof vi.fn>;
    getSpocVillages: ReturnType<typeof vi.fn>;
    getSpocVillagersList: ReturnType<typeof vi.fn>;
    listServiceIssues: ReturnType<typeof vi.fn>;
    createServiceIssue: ReturnType<typeof vi.fn>;
    updateServiceIssueStatus: ReturnType<typeof vi.fn>;
    updateServiceIssue: ReturnType<typeof vi.fn>;
    deleteServiceIssue: ReturnType<typeof vi.fn>;
    getServiceIssueById: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    spocServiceSpy = {
      getSpocVillages: vi.fn(() =>
        of({
          body: {
            success: true,
            data: [{ id: 'v-1', name: 'Rampur', village_code: 'V001' }],
          },
        }),
      ),
      getSpocDashboard: vi.fn(() =>
        of({
          body: {
            success: true,
            data: {
              assignedVillages: [{ id: 'v-1', name: 'Rampur', village_code: 'V001' }],
              serviceChart: [{ categoryId: 'cat-1', serviceName: 'Handpump Repair', open: 1, close: 0, cancel: 0, total: 1 }],
              summary: { total: 1, pending: 1, completed: 0, cancelled: 0, totalVillagers: 1, assignedVillagesCount: 1 },
              latestServices: [],
            },
          },
        }),
      ),
      getSpocVillagersList: vi.fn(() =>
        of({
          body: {
            success: true,
            data: [
              {
                id: 'vil-1',
                fullName: 'Mohan Lal',
                villagerCode: 'S1-0001',
                villageId: 'v-1',
                is_deleted: false,
              },
            ],
          },
        }),
      ),
      listServiceIssues: vi.fn(() =>
        of({
          body: {
            success: true,
            data: [
              {
                id: 'iss-1',
                issueNumber: 'ISS-001',
                remarks: 'Handpump repair near ward 3',
                status: 'PENDING',
                category: { id: 'cat-1', category_name: 'Handpump Repair' },
                villager: { id: 'vil-1', fullName: 'Mohan Lal', villagerCode: 'S1-0001' },
                village: { id: 'v-1', name: 'Rampur' },
              },
            ],
          },
        }),
      ),
      createServiceIssue: vi.fn(() =>
        of({ status: 201, body: { success: true, message: 'Service issued successfully', data: { id: 'iss-2' } } }),
      ),
      updateServiceIssueStatus: vi.fn(() => of({ body: { success: true } })),
      updateServiceIssue: vi.fn(() => of({ body: { success: true } })),
      deleteServiceIssue: vi.fn(() => of({ body: { success: true } })),
      getServiceIssueById: vi.fn(() => of({ body: { success: true, data: { id: 'iss-1' } } })),
    };

    await TestBed.configureTestingModule({
      imports: [SpocServiceIssues],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: BsModalService, useValue: { show: () => ({ hide: () => {} }) } },
        { provide: SpocService, useValue: spocServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpocServiceIssues);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should auto-select single assigned village, load villagers, and display issues list', () => {
    expect(component).toBeTruthy();
    expect(component['issueVillageId']()).toBe('v-1');
    expect(spocServiceSpy.getSpocVillagersList).toHaveBeenCalledWith({ villageId: 'v-1', status: 'true' });
    expect(component['issues']().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('ISS-001');
  });

  it('should submit a new service issue and reload list', () => {
    component['issueVillageId'].set('v-1');
    component['issueVillagerId'].set('vil-1');
    component['issueCategoryId'].set('cat-1');
    component['issueRemarks'].set('Ward 3 water pipeline leak');

    component.onCreateIssueSubmit(new Event('submit'));

    expect(spocServiceSpy.createServiceIssue).toHaveBeenCalledWith({
      villageId: 'v-1',
      villagerId: 'vil-1',
      categoryId: 'cat-1',
      remarks: 'Ward 3 water pipeline leak',
    });
    expect(spocServiceSpy.listServiceIssues).toHaveBeenCalledTimes(2);
  });

  it('should update service issue status and reload list', () => {
    const issue = component['issues']()[0];
    component.openStatusModal(issue, 'COMPLETED');
    component['nextStatusRemarks'].set('Fixed by technician');
    component.submitStatusUpdate(new Event('submit'));

    expect(spocServiceSpy.updateServiceIssueStatus).toHaveBeenCalledWith('iss-1', {
      status: 'COMPLETED',
      statusRemarks: 'Fixed by technician',
    });
  });
});
