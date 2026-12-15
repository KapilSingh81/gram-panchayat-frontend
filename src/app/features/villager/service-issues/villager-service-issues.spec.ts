import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { VillagerPortalService } from '../services/villager-portal.service';
import { VillagerServiceIssues } from './villager-service-issues';

describe('VillagerServiceIssues', () => {
  let component: VillagerServiceIssues;
  let fixture: ComponentFixture<VillagerServiceIssues>;
  let portalSpy: {
    getServiceCategories: ReturnType<typeof vi.fn>;
    listMyServiceIssues: ReturnType<typeof vi.fn>;
    getMyServiceIssueById: ReturnType<typeof vi.fn>;
    createMyServiceIssue: ReturnType<typeof vi.fn>;
    updateMyServiceIssue: ReturnType<typeof vi.fn>;
    cancelMyServiceIssue: ReturnType<typeof vi.fn>;
    deleteMyServiceIssue: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    portalSpy = {
      getServiceCategories: vi.fn(() =>
        of({
          body: {
            success: true,
            data: [{ id: 'cat-1', category_name: 'Handpump Repair' }],
          },
        }),
      ),
      listMyServiceIssues: vi.fn(() =>
        of({
          body: {
            success: true,
            data: [
              {
                id: 'iss-1',
                issueNumber: 'SRV-00001',
                remarks: 'Handpump repair near ward 3',
                status: 'PENDING',
                categoryId: 'cat-1',
                category: { id: 'cat-1', category_name: 'Handpump Repair' },
                village: { id: 'v-1', name: 'Rampur' },
                spoc: { id: 'spoc-1', fullName: 'Ramesh Patel' },
              },
            ],
          },
        }),
      ),
      getMyServiceIssueById: vi.fn(() => of({ body: { success: true, data: { id: 'iss-1' } } })),
      createMyServiceIssue: vi.fn(() =>
        of({
          status: 201,
          body: { success: true, message: 'Service issued successfully', data: { id: 'iss-2' } },
        }),
      ),
      updateMyServiceIssue: vi.fn(() => of({ body: { success: true } })),
      cancelMyServiceIssue: vi.fn(() => of({ body: { success: true } })),
      deleteMyServiceIssue: vi.fn(() => of({ body: { success: true } })),
    };

    await TestBed.configureTestingModule({
      imports: [VillagerServiceIssues],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: VillagerPortalService, useValue: portalSpy },
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({
              id: 'vil-1',
              fullName: 'Kisan Farmer',
              villagerCode: 'S1-0001',
            }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VillagerServiceIssues);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should load categories and villager service issues on init', () => {
    expect(component).toBeTruthy();
    expect(portalSpy.getServiceCategories).toHaveBeenCalled();
    expect(portalSpy.listMyServiceIssues).toHaveBeenCalled();
    expect(component['issues']().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('SRV-00001');
    expect(fixture.nativeElement.textContent).toContain('Handpump Repair');
  });

  it('should submit a new self-service issue and reload list', () => {
    component['issueCategoryId'].set('cat-1');
    component['issueRemarks'].set('Street light not working near temple');

    component.onCreateIssueSubmit(new Event('submit'));

    expect(portalSpy.createMyServiceIssue).toHaveBeenCalledWith({
      categoryId: 'cat-1',
      remarks: 'Street light not working near temple',
    });
    expect(portalSpy.listMyServiceIssues).toHaveBeenCalledTimes(2);
  });

  it('should cancel a pending service issue and reload list', () => {
    const issue = component['issues']()[0];
    component.openCancelModal(issue);
    component['cancelReason'].set('Resolved on our own');
    component.submitCancelIssue(new Event('submit'));

    expect(portalSpy.cancelMyServiceIssue).toHaveBeenCalledWith('iss-1', 'Resolved on our own');
    expect(portalSpy.listMyServiceIssues).toHaveBeenCalledTimes(2);
  });
});
