import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DeleteConfirmation } from '../../shared/components/delete-confirmation/delete-confirmation';
import { SearchableSelect } from '../../shared/components/searchable-select/searchable-select';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import { VillagerRecord } from '../../admin/master/villager-master/service/villager-master.service';
import {
  CanonicalIssueStatus,
  extractServiceIssueList,
  getIssueCategoryName,
  getIssueStatusBadgeClass,
  getIssueStatusLabel,
  getIssueVillagerCode,
  getIssueVillagerName,
  getIssueVillageName,
  normalizeIssueStatus,
  ServiceIssueRecord,
  SpocAssignedVillage,
  SpocService,
} from '../services/spoc.service';
import { SpocCreateVillager } from '../villagers/spoc-create-villager/spoc-create-villager';

export interface VillagerOption {
  id: string;
  label: string;
  villageId?: string;
}

@Component({
  selector: 'app-spoc-service-issues',
  imports: [CommonModule, SearchableSelect, DeleteConfirmation],
  templateUrl: './spoc-service-issues.html',
  styleUrl: './spoc-service-issues.scss',
})
export class SpocServiceIssues implements OnInit, OnDestroy {
  private readonly spocService = inject(SpocService);
  private readonly notification = inject(NotificationService);
  private readonly modalService = inject(BsModalService);

  private villagerModalRef?: BsModalRef<SpocCreateVillager>;

  // Metadata options
  protected readonly assignedVillages = signal<SpocAssignedVillage[]>([]);
  protected readonly categories = signal<Array<{ id: string; name: string }>>([]);
  protected readonly formVillagers = signal<VillagerOption[]>([]);
  protected readonly filterVillagers = signal<VillagerOption[]>([]);

  protected readonly isLoadingMeta = signal<boolean>(false);
  protected readonly isLoadingFormVillagers = signal<boolean>(false);
  protected readonly isLoadingFilterVillagers = signal<boolean>(false);

  // Issue New Service Form signals
  protected readonly issueVillageId = signal<string>('');
  protected readonly issueVillagerId = signal<string>('');
  protected readonly issueCategoryId = signal<string>('');
  protected readonly issueRemarks = signal<string>('');
  protected readonly formError = signal<string | null>(null);
  protected readonly isCreatingIssue = signal<boolean>(false);

  // List & Filter signals
  protected readonly issues = signal<ServiceIssueRecord[]>([]);
  protected readonly totalServerCount = signal<number>(0);
  protected readonly isServerPaginated = signal<boolean>(false);
  protected readonly isLoadingList = signal<boolean>(false);
  protected readonly listError = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly filterVillageId = signal<string>('');
  protected readonly filterVillagerId = signal<string>('');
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

  protected readonly canonicalStatusOptions = [
    { value: 'PENDING', label: 'Pending (Open)' },
    { value: 'COMPLETED', label: 'Completed (Closed)' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  // View Details modal
  protected readonly viewedIssue = signal<ServiceIssueRecord | null>(null);
  protected readonly isLoadingDetail = signal<boolean>(false);

  // Status Update modal
  protected readonly statusModalIssue = signal<ServiceIssueRecord | null>(null);
  protected readonly nextStatus = signal<CanonicalIssueStatus>('COMPLETED');
  protected readonly nextStatusRemarks = signal<string>('');
  protected readonly isUpdatingStatus = signal<boolean>(false);

  // Edit Issue modal
  protected readonly editModalIssue = signal<ServiceIssueRecord | null>(null);
  protected readonly editCategoryId = signal<string>('');
  protected readonly editRemarks = signal<string>('');
  protected readonly editStatus = signal<CanonicalIssueStatus>('PENDING');
  protected readonly editStatusRemarks = signal<string>('');
  protected readonly editError = signal<string | null>(null);
  protected readonly isUpdatingIssue = signal<boolean>(false);

  // Delete Confirmation modal
  protected readonly issueToDelete = signal<ServiceIssueRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);

  protected readonly hasAnyListFilter = computed(() =>
    Boolean(
      this.searchQuery().trim() ||
        this.filterVillageId() ||
        this.filterVillagerId() ||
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
  protected readonly getVillagerName = getIssueVillagerName;
  protected readonly getVillagerCode = getIssueVillagerCode;
  protected readonly getVillageName = getIssueVillageName;
  protected readonly getStatusLabel = getIssueStatusLabel;
  protected readonly getStatusBadgeClass = getIssueStatusBadgeClass;

  ngOnInit(): void {
    this.loadMetadata();
    this.loadFilterVillagers();
    this.loadIssues();
  }

  ngOnDestroy(): void {
    this.villagerModalRef?.hide();
  }

  private mapVillagersToOptions(list: VillagerRecord[]): VillagerOption[] {
    return list
      .filter((v) => !v.is_deleted)
      .map((v) => {
        const codePart = v.villagerCode ? ` (${v.villagerCode})` : v.phoneNumber ? ` (${v.phoneNumber})` : '';
        return {
          id: v.id,
          label: `${v.fullName}${codePart}`,
          villageId: v.villageId || v.village?.id,
        };
      });
  }

  private loadMetadata(): void {
    this.isLoadingMeta.set(true);

    this.spocService.getSpocVillages().subscribe({
      next: (res: any) => {
        const villages: SpocAssignedVillage[] = Array.isArray(res?.body?.data)
          ? res.body.data
          : [];
        if (villages.length > 0) {
          this.assignedVillages.set(villages);
          if (!this.issueVillageId() && villages.length === 1) {
            this.onIssueVillageChange(villages[0].id);
          }
        }
      },
    });

    this.spocService.getSpocDashboard().subscribe({
      next: (res: any) => {
        this.isLoadingMeta.set(false);
        const data = res?.body?.data;
        if (this.assignedVillages().length === 0) {
          const villages: SpocAssignedVillage[] = Array.isArray(data?.assignedVillages)
            ? data.assignedVillages
            : [];
          this.assignedVillages.set(villages);
          if (!this.issueVillageId() && villages.length === 1) {
            this.onIssueVillageChange(villages[0].id);
          }
        }

        const serviceChart = Array.isArray(data?.serviceChart) ? data.serviceChart : [];
        this.categories.set(
          serviceChart.map((row: any) => ({
            id: row.categoryId,
            name: row.serviceName,
          })),
        );
      },
      error: () => {
        this.isLoadingMeta.set(false);
      },
    });
  }

  onIssueVillageChange(villageId: string): void {
    this.issueVillageId.set(villageId);
    this.issueVillagerId.set('');
    this.formError.set(null);

    if (!villageId) {
      this.formVillagers.set([]);
      return;
    }

    this.isLoadingFormVillagers.set(true);
    this.spocService.getSpocVillagersList({ villageId, status: 'true' }).subscribe({
      next: (res: any) => {
        this.isLoadingFormVillagers.set(false);
        const list = Array.isArray(res?.body?.data) ? (res.body.data as VillagerRecord[]) : [];
        this.formVillagers.set(this.mapVillagersToOptions(list));
      },
      error: () => {
        this.isLoadingFormVillagers.set(false);
        this.formVillagers.set([]);
      },
    });
  }

  private loadFilterVillagers(villageId?: string): void {
    this.isLoadingFilterVillagers.set(true);
    this.spocService
      .getSpocVillagersList({
        villageId: villageId || undefined,
        status: 'true',
      })
      .subscribe({
        next: (res: any) => {
          this.isLoadingFilterVillagers.set(false);
          const list = Array.isArray(res?.body?.data) ? (res.body.data as VillagerRecord[]) : [];
          this.filterVillagers.set(this.mapVillagersToOptions(list));
        },
        error: () => {
          this.isLoadingFilterVillagers.set(false);
          this.filterVillagers.set([]);
        },
      });
  }

  onCreateIssueSubmit(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    if (!this.issueVillageId() && this.assignedVillages().length !== 1) {
      this.formError.set('Please select a village.');
      return;
    }
    if (!this.issueVillagerId()) {
      this.formError.set('Please select a villager.');
      return;
    }
    if (!this.issueCategoryId()) {
      this.formError.set('Please select a service / category.');
      return;
    }
    if (!this.issueRemarks().trim()) {
      this.formError.set('Please enter remarks for the service issue.');
      return;
    }

    this.isCreatingIssue.set(true);
    this.spocService
      .createServiceIssue({
        villageId: this.issueVillageId() || undefined,
        villagerId: this.issueVillagerId(),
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
    this.issueVillagerId.set('');
    this.issueCategoryId.set('');
    this.issueRemarks.set('');
    this.formError.set(null);
    if (this.assignedVillages().length === 1) {
      this.issueVillageId.set(this.assignedVillages()[0].id);
    }
  }

  openAddVillagerModal(): void {
    const initialState: ModalOptions<SpocCreateVillager> = {
      initialState: {
        editData: '',
        assignedVillages: this.assignedVillages(),
        initialVillageId: this.issueVillageId(),
      },
    };
    this.villagerModalRef = this.modalService.show(
      SpocCreateVillager,
      Object.assign(initialState, {
        id: 'spoc-inline-villager-modal',
        class: 'modal-lg modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.villagerModalRef?.content?.villagerSaved.subscribe((saved) => {
      this.loadFilterVillagers(this.filterVillageId() || undefined);
      const targetVillageId = saved?.villageId || this.issueVillageId();
      if (targetVillageId) {
        this.issueVillageId.set(targetVillageId);
        this.isLoadingFormVillagers.set(true);
        this.spocService
          .getSpocVillagersList({ villageId: targetVillageId, status: 'true' })
          .subscribe({
            next: (res: any) => {
              this.isLoadingFormVillagers.set(false);
              const list = Array.isArray(res?.body?.data) ? (res.body.data as VillagerRecord[]) : [];
              this.formVillagers.set(this.mapVillagersToOptions(list));
              if (saved?.id) {
                this.issueVillagerId.set(saved.id);
              }
            },
            error: () => {
              this.isLoadingFormVillagers.set(false);
            },
          });
      }
    });
  }

  loadIssues(): void {
    this.isLoadingList.set(true);
    this.listError.set(null);

    this.spocService
      .listServiceIssues({
        villageId: this.filterVillageId() || undefined,
        villagerId: this.filterVillagerId() || undefined,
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

  onFilterVillageChange(villageId: string): void {
    this.filterVillageId.set(villageId);
    this.filterVillagerId.set('');
    this.currentPage.set(1);
    this.loadFilterVillagers(villageId || undefined);
    this.loadIssues();
  }

  onFilterVillagerChange(villagerId: string): void {
    this.filterVillagerId.set(villagerId);
    this.currentPage.set(1);
    this.loadIssues();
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
    this.filterVillageId.set('');
    this.filterVillagerId.set('');
    this.filterCategoryId.set('');
    this.filterStatus.set('');
    this.fromDate.set('');
    this.toDate.set('');
    this.currentPage.set(1);
    this.loadFilterVillagers();
    this.loadIssues();
  }

  // View Detail Modal
  openViewModal(issue: ServiceIssueRecord): void {
    this.viewedIssue.set(issue);
    this.isLoadingDetail.set(true);
    this.spocService.getServiceIssueById(issue.id).subscribe({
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

  // Status Modal
  openStatusModal(issue: ServiceIssueRecord, presetStatus?: CanonicalIssueStatus): void {
    this.statusModalIssue.set(issue);
    const current = normalizeIssueStatus(issue.status);
    this.nextStatus.set(presetStatus ?? (current === 'PENDING' ? 'COMPLETED' : current));
    this.nextStatusRemarks.set(issue.statusRemarks || '');
  }

  closeStatusModal(): void {
    if (this.isUpdatingStatus()) return;
    this.statusModalIssue.set(null);
  }

  submitStatusUpdate(event: Event): void {
    event.preventDefault();
    const issue = this.statusModalIssue();
    if (!issue || this.isUpdatingStatus()) return;

    this.isUpdatingStatus.set(true);
    this.spocService
      .updateServiceIssueStatus(issue.id, {
        status: this.nextStatus(),
        statusRemarks: this.nextStatusRemarks().trim() || undefined,
      })
      .subscribe({
        next: (res: any) => {
          this.isUpdatingStatus.set(false);
          const body = res?.body;
          if (body?.success) {
            this.notification.success(body?.message || 'Service issue status updated.');
            this.statusModalIssue.set(null);
            this.loadIssues();
          } else {
            this.notification.error(
              res?.error?.message || body?.message || 'Failed to update status.',
            );
          }
        },
        error: (err: any) => {
          this.isUpdatingStatus.set(false);
          this.notification.error(err?.error?.message || 'Failed to update status.');
        },
      });
  }

  // Edit Modal
  openEditModal(issue: ServiceIssueRecord): void {
    this.editModalIssue.set(issue);
    this.editCategoryId.set(issue.categoryId || issue.category?.id || issue.service?.id || '');
    this.editRemarks.set(issue.remarks || '');
    this.editStatus.set(normalizeIssueStatus(issue.status));
    this.editStatusRemarks.set(issue.statusRemarks || '');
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
    this.spocService
      .updateServiceIssue(issue.id, {
        categoryId: this.editCategoryId(),
        remarks: this.editRemarks().trim(),
        status: this.editStatus(),
        statusRemarks: this.editStatusRemarks().trim() || undefined,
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

  // Delete Modal
  openDeleteModal(issue: ServiceIssueRecord): void {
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
    this.spocService.deleteServiceIssue(target.id).subscribe({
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
