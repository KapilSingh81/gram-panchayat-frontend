import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DeleteConfirmation } from '../../shared/components/delete-confirmation/delete-confirmation';
import { SearchableSelect } from '../../shared/components/searchable-select/searchable-select';
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import {
  extractServiceIssueList,
  getIssueCategoryName,
  getIssueStatusBadgeClass,
  getIssueStatusLabel,
  getIssueVillageName,
  normalizeIssueStatus,
  ServiceIssueRecord,
} from '../../spoc/services/spoc.service';
import {
  ServiceCategoryOption,
  VillagerPortalService,
} from '../services/villager-portal.service';

@Component({
  selector: 'app-villager-service-issues',
  imports: [CommonModule, SearchableSelect, DeleteConfirmation],
  templateUrl: './villager-service-issues.html',
  styleUrl: './villager-service-issues.scss',
})
export class VillagerServiceIssues implements OnInit {
  private readonly portalService = inject(VillagerPortalService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  protected readonly currentUser = this.authService.currentUser;
  protected readonly categories = signal<Array<{ id: string; name: string }>>([]);
  protected readonly isLoadingCategories = signal<boolean>(false);

  // Create form signals
  protected readonly issueCategoryId = signal<string>('');
  protected readonly issueRemarks = signal<string>('');
  protected readonly formError = signal<string | null>(null);
  protected readonly isCreatingIssue = signal<boolean>(false);

  // List & filter signals
  protected readonly issues = signal<ServiceIssueRecord[]>([]);
  protected readonly totalServerCount = signal<number>(0);
  protected readonly isServerPaginated = signal<boolean>(false);
  protected readonly isLoadingList = signal<boolean>(false);
  protected readonly listError = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly filterCategoryId = signal<string>('');
  protected readonly filterStatus = signal<string>('');
  protected readonly fromDate = signal<string>('');
  protected readonly toDate = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  protected readonly statusFilterOptions = [
    { value: 'PENDING', label: 'Pending (Open)' },
    { value: 'COMPLETED', label: 'Completed (Closed)' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  // View modal
  protected readonly viewedIssue = signal<ServiceIssueRecord | null>(null);
  protected readonly isLoadingDetail = signal<boolean>(false);

  // Edit modal (PENDING only)
  protected readonly editModalIssue = signal<ServiceIssueRecord | null>(null);
  protected readonly editCategoryId = signal<string>('');
  protected readonly editRemarks = signal<string>('');
  protected readonly editError = signal<string | null>(null);
  protected readonly isUpdatingIssue = signal<boolean>(false);

  // Cancel modal (PENDING only)
  protected readonly cancelModalIssue = signal<ServiceIssueRecord | null>(null);
  protected readonly cancelReason = signal<string>('');
  protected readonly isCancellingIssue = signal<boolean>(false);

  // Delete confirmation modal (PENDING only)
  protected readonly issueToDelete = signal<ServiceIssueRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);

  protected readonly hasAnyListFilter = computed(() =>
    Boolean(
      this.searchQuery().trim() ||
        this.filterCategoryId() ||
        this.filterStatus() ||
        this.fromDate() ||
        this.toDate(),
    ),
  );

  protected readonly totalEntries = computed(() =>
    this.isServerPaginated() ? this.totalServerCount() : this.issues().length,
  );

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalEntries() / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly displayedIssues = computed(() => {
    const rows = this.issues();
    if (this.isServerPaginated()) return rows;
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return rows.slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.totalEntries() === 0) return 0;
    return (Math.min(this.currentPage(), this.totalPages()) - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.pageStartIndex() + this.pageSize() - 1, this.totalEntries()),
  );

  protected readonly getCategoryName = getIssueCategoryName;
  protected readonly getVillageName = getIssueVillageName;
  protected readonly getStatusLabel = getIssueStatusLabel;
  protected readonly getStatusBadgeClass = getIssueStatusBadgeClass;

  ngOnInit(): void {
    this.loadCategories();
    this.loadIssues();
  }

  protected isPending(issue: ServiceIssueRecord | null | undefined): boolean {
    return normalizeIssueStatus(issue?.status) === 'PENDING';
  }

  protected getAssignedSpocName(issue: ServiceIssueRecord | null | undefined): string {
    const spoc = (issue as any)?.spoc;
    if (spoc?.fullName) return spoc.fullName;
    if (spoc?.username) return spoc.username;
    return 'Village Panchayat SPOC';
  }

  loadCategories(): void {
    this.isLoadingCategories.set(true);
    this.portalService.getServiceCategories().subscribe({
      next: (res: any) => {
        this.isLoadingCategories.set(false);
        const list = Array.isArray(res?.body?.data)
          ? (res.body.data as ServiceCategoryOption[])
          : [];
        this.categories.set(
          list.map((c) => ({
            id: c.id,
            name: c.category_name,
          })),
        );
      },
      error: () => {
        this.isLoadingCategories.set(false);
        this.categories.set([]);
      },
    });
  }

  loadIssues(): void {
    this.isLoadingList.set(true);
    this.listError.set(null);

    this.portalService
      .listMyServiceIssues({
        categoryId: this.filterCategoryId() || undefined,
        status: (this.filterStatus() as any) || undefined,
        fromDate: this.fromDate() || undefined,
        toDate: this.toDate() || undefined,
        search: this.searchQuery().trim() || undefined,
        page: this.currentPage(),
        limit: this.pageSize(),
      })
      .subscribe({
        next: (res: any) => {
          this.isLoadingList.set(false);
          const body = res?.body;
          if (body?.success) {
            const parsed = extractServiceIssueList(body);
            this.issues.set(parsed.items);
            this.totalServerCount.set(parsed.total);
            this.isServerPaginated.set(parsed.isServerPaginated);
          } else {
            const msg = res?.error?.message || body?.message || 'Unable to load service issues.';
            this.listError.set(msg);
            this.notification.error(msg);
          }
        },
        error: (err: any) => {
          this.isLoadingList.set(false);
          const msg = err?.error?.message || 'Failed to load service issues.';
          this.listError.set(msg);
          this.notification.error(msg);
        },
      });
  }

  onCreateIssueSubmit(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    if (!this.issueCategoryId()) {
      this.formError.set('Please select a service / category.');
      return;
    }
    if (!this.issueRemarks().trim()) {
      this.formError.set('Please enter remarks describing your service request.');
      return;
    }

    this.isCreatingIssue.set(true);
    this.portalService
      .createMyServiceIssue({
        categoryId: this.issueCategoryId(),
        remarks: this.issueRemarks().trim(),
      })
      .subscribe({
        next: (res: any) => {
          this.isCreatingIssue.set(false);
          const body = res?.body;
          if (body?.success || res?.status === 201 || res?.status === 200) {
            this.notification.success(body?.message || 'Service issued successfully.');
            this.resetCreateForm();
            this.currentPage.set(1);
            this.loadIssues();
          } else {
            const msg = res?.error?.message || body?.message || 'Unable to issue service.';
            this.formError.set(msg);
            this.notification.error(msg);
          }
        },
        error: (err: any) => {
          this.isCreatingIssue.set(false);
          const msg = err?.error?.message || 'Failed to issue service.';
          this.formError.set(msg);
          this.notification.error(msg);
        },
      });
  }

  resetCreateForm(): void {
    this.issueCategoryId.set('');
    this.issueRemarks.set('');
    this.formError.set(null);
  }

  onFilterCategoryChange(categoryId: string): void {
    this.filterCategoryId.set(categoryId);
    this.currentPage.set(1);
    this.loadIssues();
  }

  onFilterStatusChange(status: string): void {
    this.filterStatus.set(status);
    this.currentPage.set(1);
    this.loadIssues();
  }

  onFromDateChange(value: string): void {
    this.fromDate.set(value);
    this.currentPage.set(1);
    this.loadIssues();
  }

  onToDateChange(value: string): void {
    this.toDate.set(value);
    this.currentPage.set(1);
    this.loadIssues();
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
    this.loadIssues();
  }

  onPageSizeChange(value: string): void {
    this.pageSize.set(Number(value) || 10);
    this.currentPage.set(1);
    this.loadIssues();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    if (this.isServerPaginated()) {
      this.loadIssues();
    }
  }

  clearListFilters(): void {
    this.searchQuery.set('');
    this.filterCategoryId.set('');
    this.filterStatus.set('');
    this.fromDate.set('');
    this.toDate.set('');
    this.currentPage.set(1);
    this.loadIssues();
  }

  openViewModal(issue: ServiceIssueRecord): void {
    this.viewedIssue.set(issue);
    this.isLoadingDetail.set(true);
    this.portalService.getMyServiceIssueById(issue.id).subscribe({
      next: (res: any) => {
        this.isLoadingDetail.set(false);
        if (res?.body?.success && res?.body?.data) {
          this.viewedIssue.set(res.body.data as ServiceIssueRecord);
        }
      },
      error: () => {
        this.isLoadingDetail.set(false);
      },
    });
  }

  closeViewModal(): void {
    this.viewedIssue.set(null);
  }

  openEditModal(issue: ServiceIssueRecord): void {
    if (!this.isPending(issue)) return;
    this.editModalIssue.set(issue);
    this.editCategoryId.set(issue.categoryId || issue.category?.id || issue.service?.id || '');
    this.editRemarks.set(issue.remarks || '');
    this.editError.set(null);
  }

  closeEditModal(): void {
    if (this.isUpdatingIssue()) return;
    this.editModalIssue.set(null);
    this.editError.set(null);
  }

  submitEditIssue(event: Event): void {
    event.preventDefault();
    const issue = this.editModalIssue();
    if (!issue || this.isUpdatingIssue()) return;

    if (!this.editCategoryId()) {
      this.editError.set('Please select a service / category.');
      return;
    }
    if (!this.editRemarks().trim()) {
      this.editError.set('Remarks are required.');
      return;
    }

    this.editError.set(null);
    this.isUpdatingIssue.set(true);
    this.portalService
      .updateMyServiceIssue(issue.id, {
        categoryId: this.editCategoryId(),
        remarks: this.editRemarks().trim(),
      })
      .subscribe({
        next: (res: any) => {
          this.isUpdatingIssue.set(false);
          const body = res?.body;
          if (body?.success) {
            this.notification.success(body?.message || 'Service issue updated successfully.');
            this.editModalIssue.set(null);
            this.loadIssues();
          } else {
            const msg = res?.error?.message || body?.message || 'Failed to update service issue.';
            this.editError.set(msg);
            this.notification.error(msg);
          }
        },
        error: (err: any) => {
          this.isUpdatingIssue.set(false);
          const msg = err?.error?.message || 'Failed to update service issue.';
          this.editError.set(msg);
          this.notification.error(msg);
        },
      });
  }

  openCancelModal(issue: ServiceIssueRecord): void {
    if (!this.isPending(issue)) return;
    this.cancelModalIssue.set(issue);
    this.cancelReason.set('');
  }

  closeCancelModal(): void {
    if (this.isCancellingIssue()) return;
    this.cancelModalIssue.set(null);
  }

  submitCancelIssue(event: Event): void {
    event.preventDefault();
    const target = this.cancelModalIssue();
    if (!target || this.isCancellingIssue()) return;

    this.isCancellingIssue.set(true);
    this.portalService
      .cancelMyServiceIssue(target.id, this.cancelReason().trim() || undefined)
      .subscribe({
        next: (res: any) => {
          this.isCancellingIssue.set(false);
          const body = res?.body;
          if (body?.success) {
            this.notification.success(body?.message || 'Service issue cancelled.');
            this.cancelModalIssue.set(null);
            this.loadIssues();
          } else {
            this.notification.error(
              res?.error?.message || body?.message || 'Failed to cancel service issue.',
            );
          }
        },
        error: (err: any) => {
          this.isCancellingIssue.set(false);
          this.notification.error(err?.error?.message || 'Failed to cancel service issue.');
        },
      });
  }

  openDeleteModal(issue: ServiceIssueRecord): void {
    if (!this.isPending(issue)) return;
    this.issueToDelete.set(issue);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) return;
    this.issueToDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.issueToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.portalService.deleteMyServiceIssue(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success) {
          this.notification.success(body?.message || 'Service issue deleted successfully.');
          this.issueToDelete.set(null);
          this.loadIssues();
        } else {
          this.notification.error(
            res?.error?.message || body?.message || 'Failed to delete service issue.',
          );
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete service issue.');
      },
    });
  }
}
