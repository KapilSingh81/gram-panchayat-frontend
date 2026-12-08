import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DeleteConfirmation } from '../../../shared/components/delete-confirmation/delete-confirmation';
import { SearchableSelect } from '../../../shared/components/searchable-select/searchable-select';
import { NotificationService } from '../../../shared/services/notification-service/notificaiton';
import { resolveProfileImageUrl } from '../../../shared/services/auth-service/auth-service';
import {
  VillagerMasterService,
  VillagerRecord,
} from '../../../admin/master/villager-master/service/villager-master.service';
import { SpocAssignedVillage, SpocService } from '../../services/spoc.service';
import { SpocCreateVillager } from '../spoc-create-villager/spoc-create-villager';

@Component({
  selector: 'app-spoc-villager-list',
  imports: [CommonModule, DeleteConfirmation, SearchableSelect],
  templateUrl: './spoc-villager-list.html',
  styleUrl: './spoc-villager-list.scss',
})
export class SpocVillagerList implements OnInit, OnDestroy {
  private readonly spocService = inject(SpocService);
  private readonly villagerService = inject(VillagerMasterService);
  private readonly notification = inject(NotificationService);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<SpocCreateVillager>;

  protected readonly assignedVillages = signal<SpocAssignedVillage[]>([]);
  protected readonly selectedVillageId = signal<string>('');
  protected readonly selectedStatus = signal<'true' | 'false' | ''>('');
  protected readonly searchQuery = signal<string>('');

  protected readonly statusOptions = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
  ];

  protected readonly villagers = signal<VillagerRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  protected readonly villagerToDelete = signal<VillagerRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);
  protected readonly resolveProfileImageUrl = resolveProfileImageUrl;

  protected readonly filteredVillagers = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.villagers();

    return this.villagers().filter(
      (item) =>
        item.fullName?.toLowerCase().includes(query) ||
        item.villagerCode?.toLowerCase().includes(query) ||
        item.voterId?.toLowerCase().includes(query) ||
        item.phoneNumber?.toLowerCase().includes(query) ||
        item.aadharNumber?.toLowerCase().includes(query) ||
        item.village?.name?.toLowerCase().includes(query),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredVillagers().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly paginatedVillagers = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return this.filteredVillagers().slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.filteredVillagers().length === 0) return 0;
    return (Math.min(this.currentPage(), this.totalPages()) - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.pageStartIndex() + this.pageSize() - 1, this.filteredVillagers().length),
  );

  ngOnInit(): void {
    this.loadAssignedVillages();
    this.loadVillagers();
  }

  ngOnDestroy(): void {
    this.modalRef?.hide();
  }

  private loadAssignedVillages(): void {
    this.spocService.getSpocVillages().subscribe({
      next: (res: any) => {
        const list = res?.body?.data;
        const villages: SpocAssignedVillage[] = Array.isArray(list) ? list : [];
        this.assignedVillages.set(villages);
      },
      error: () => {
        this.assignedVillages.set([]);
      },
    });
  }

  loadVillagers(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.spocService
      .getSpocVillagersList({
        villageId: this.selectedVillageId() || undefined,
        status: this.selectedStatus() || undefined,
      })
      .subscribe({
        next: (res: any) => {
          this.isLoading.set(false);
          const body = res?.body;
          if (body?.success && Array.isArray(body?.data)) {
            const activeList = (body.data as VillagerRecord[]).filter((item) => !item.is_deleted);
            this.villagers.set(activeList);
            if (this.currentPage() > this.totalPages()) {
              this.currentPage.set(this.totalPages());
            }
          } else {
            const msg = res?.error?.message || body?.message || 'Unable to fetch villagers.';
            this.errorMessage.set(msg);
            this.notification.error(msg);
          }
        },
        error: (err: any) => {
          this.isLoading.set(false);
          const msg = err?.error?.message || 'Failed to load villagers.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        },
      });
  }

  onVillageChange(villageId: string): void {
    this.selectedVillageId.set(villageId);
    this.currentPage.set(1);
    this.loadVillagers();
  }

  onStatusChange(status: string): void {
    this.selectedStatus.set(status === 'true' || status === 'false' ? status : '');
    this.currentPage.set(1);
    this.loadVillagers();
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

  openCreateModal(value?: VillagerRecord): void {
    const initialState: ModalOptions<SpocCreateVillager> = {
      initialState: {
        editData: value ? value : '',
        assignedVillages: this.assignedVillages(),
        initialVillageId: this.selectedVillageId(),
      },
    };
    this.modalRef = this.modalService.show(
      SpocCreateVillager,
      Object.assign(initialState, {
        id: 'spoc-villager-modal',
        class: 'modal-lg modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.modalRef?.content?.mapdata.subscribe(() => {
      this.loadVillagers();
    });
  }

  openDeleteModal(villager: VillagerRecord): void {
    this.villagerToDelete.set(villager);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) return;
    this.villagerToDelete.set(null);
  }

  confirmDelete(): void {
    const target = this.villagerToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.villagerService.deleteVillager(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success) {
          this.notification.success(
            body?.message || `Villager "${target.fullName}" deleted successfully.`,
          );
          this.villagerToDelete.set(null);
          this.loadVillagers();
        } else {
          this.notification.error(
            res?.error?.message || body?.message || 'Failed to delete villager.',
          );
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete villager.');
      },
    });
  }
}
