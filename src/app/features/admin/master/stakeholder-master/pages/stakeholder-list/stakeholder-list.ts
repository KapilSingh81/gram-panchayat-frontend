import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DeleteConfirmation } from '../../../../../shared/components/delete-confirmation/delete-confirmation';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import {
  CommonService,
  DistrictDdlItem,
  StateDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import { resolveProfileImageUrl } from '../../../../../shared/services/auth-service/auth-service';
import {
  StakeholderMasterService,
  StakeholderRecord,
} from '../../service/stakeholder-master.service';
import { CreateStakeholder } from '../create-stakeholder/create-stakeholder';

@Component({
  selector: 'app-stakeholder-list',
  imports: [CommonModule, DeleteConfirmation, SearchableSelect],
  templateUrl: './stakeholder-list.html',
  styleUrl: './stakeholder-list.scss',
})
export class StakeholderList implements OnInit, OnDestroy {
  private readonly stakeholderService = inject(StakeholderMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<CreateStakeholder>;

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly selectedStateId = signal<string>('');
  protected readonly selectedDistrictId = signal<string>('');
  protected readonly isLoadingStates = signal<boolean>(false);
  protected readonly isLoadingDistricts = signal<boolean>(false);

  protected readonly stakeholders = signal<StakeholderRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  protected readonly stakeholderToDelete = signal<StakeholderRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);
  protected readonly resolveProfileImageUrl = resolveProfileImageUrl;

  protected readonly filteredStakeholders = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.stakeholders();

    return this.stakeholders().filter(
      (item) =>
        item.fullName.toLowerCase().includes(query) ||
        item.username?.toLowerCase().includes(query) ||
        item.email?.toLowerCase().includes(query) ||
        item.phoneNumber?.toLowerCase().includes(query) ||
        item.organization?.toLowerCase().includes(query) ||
        item.designation?.toLowerCase().includes(query),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredStakeholders().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly paginatedStakeholders = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return this.filteredStakeholders().slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.filteredStakeholders().length === 0) return 0;
    return (Math.min(this.currentPage(), this.totalPages()) - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.pageStartIndex() + this.pageSize() - 1, this.filteredStakeholders().length),
  );

  ngOnInit(): void {
    this.loadStateDropdown();
    this.loadStakeholders();
  }

  ngOnDestroy(): void {
    this.modalRef?.hide();
  }

  private loadStateDropdown(): void {
    this.isLoadingStates.set(true);
    this.commonService.getStateDropdown(this.defaultCountryId).subscribe({
      next: (res: any) => {
        this.isLoadingStates.set(false);
        const list = res?.body?.data;
        this.statesDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingStates.set(false);
        this.statesDdl.set([]);
      },
    });
  }

  private loadDistrictDropdown(stateId: string): void {
    if (!stateId) {
      this.districtsDdl.set([]);
      return;
    }
    this.isLoadingDistricts.set(true);
    this.commonService.getDistrictDropdown(stateId).subscribe({
      next: (res: any) => {
        this.isLoadingDistricts.set(false);
        const list = res?.body?.data;
        this.districtsDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingDistricts.set(false);
        this.districtsDdl.set([]);
      },
    });
  }

  loadStakeholders(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.stakeholderService
      .getStakeholderList({
        stateId: this.selectedStateId() || undefined,
        districtId: this.selectedDistrictId() || undefined,
      })
      .subscribe({
        next: (res: any) => {
          this.isLoading.set(false);
          const body = res?.body;
          if (body?.success && Array.isArray(body?.data)) {
            const activeList = (body.data as StakeholderRecord[]).filter(
              (item) => !item.is_deleted,
            );
            this.stakeholders.set(activeList);
            if (this.currentPage() > this.totalPages()) {
              this.currentPage.set(this.totalPages());
            }
          } else {
            const msg =
              res?.error?.message || body?.message || 'Unable to fetch stakeholder list.';
            this.errorMessage.set(msg);
            this.notification.error(msg);
          }
        },
        error: (err: any) => {
          this.isLoading.set(false);
          const msg = err?.error?.message || 'Failed to connect to stakeholder service.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        },
      });
  }

  onStateChange(stateId: string): void {
    this.selectedStateId.set(stateId);
    this.selectedDistrictId.set('');
    this.districtsDdl.set([]);
    this.currentPage.set(1);
    this.loadDistrictDropdown(stateId);
    this.loadStakeholders();
  }

  onDistrictChange(districtId: string): void {
    this.selectedDistrictId.set(districtId);
    this.currentPage.set(1);
    this.loadStakeholders();
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
  }

  onPageSizeChange(value: string): void {
    this.pageSize.set(Number(value) || 10);
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
  }

  openCreateModal(value?: StakeholderRecord): void {
    const initialState: ModalOptions<CreateStakeholder> = {
      initialState: {
        editData: value ? value : '',
        initialStateId: this.selectedStateId(),
        initialDistrictId: this.selectedDistrictId(),
        stateOptions: this.statesDdl(),
        districtOptions: this.districtsDdl(),
      },
    };
    this.modalRef = this.modalService.show(
      CreateStakeholder,
      Object.assign(initialState, {
        id: 'stakeholder-modal',
        class: 'modal-lg modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.modalRef?.content?.mapdata.subscribe(() => {
      this.loadStakeholders();
    });
  }

  openDeleteModal(stakeholder: StakeholderRecord): void {
    this.stakeholderToDelete.set(stakeholder);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) return;
    this.stakeholderToDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.stakeholderToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.stakeholderService.deleteStakeholder(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success) {
          this.notification.success(
            body?.message || `Stakeholder "${target.fullName}" deleted successfully.`,
          );
          this.stakeholderToDelete.set(null);
          this.loadStakeholders();
        } else {
          this.notification.error(
            res?.error?.message || body?.message || 'Failed to delete stakeholder.',
          );
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete stakeholder.');
      },
    });
  }

  getOptionId(item: { id?: string; value?: string }): string {
    return item.id || item.value || '';
  }

  getStateName(item: StateDdlItem): string {
    return item.stateName || item.name || item.label || 'Unnamed State';
  }

  getDistrictName(item: DistrictDdlItem): string {
    return item.name || item.districtName || item.label || 'Unnamed District';
  }
}
