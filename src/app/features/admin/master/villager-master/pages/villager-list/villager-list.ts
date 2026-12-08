import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DeleteConfirmation } from '../../../../../shared/components/delete-confirmation/delete-confirmation';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import {
  BlockDdlItem,
  CommonService,
  DistrictDdlItem,
  GramPanchayatDdlItem,
  StateDdlItem,
  SubDistrictDdlItem,
  VillageDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import { resolveProfileImageUrl } from '../../../../../shared/services/auth-service/auth-service';
import { VillagerMasterService, VillagerRecord } from '../../service/villager-master.service';
import { CreateVillager } from '../create-villager/create-villager';

@Component({
  selector: 'app-villager-list',
  imports: [CommonModule, DeleteConfirmation, SearchableSelect],
  templateUrl: './villager-list.html',
  styleUrl: './villager-list.scss',
})
export class VillagerList implements OnInit, OnDestroy {
  private readonly villagerService = inject(VillagerMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<CreateVillager>;

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly blocksDdl = signal<BlockDdlItem[]>([]);
  protected readonly gramPanchayatsDdl = signal<GramPanchayatDdlItem[]>([]);
  protected readonly villagesDdl = signal<VillageDdlItem[]>([]);

  protected readonly selectedStateId = signal<string>('');
  protected readonly selectedDistrictId = signal<string>('');
  protected readonly selectedSubDistrictId = signal<string>('');
  protected readonly selectedBlockId = signal<string>('');
  protected readonly selectedGramPanchayatId = signal<string>('');
  protected readonly selectedVillageId = signal<string>('');

  protected readonly isLoadingStates = signal<boolean>(false);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingSubDistricts = signal<boolean>(false);
  protected readonly isLoadingBlocks = signal<boolean>(false);
  protected readonly isLoadingGramPanchayats = signal<boolean>(false);
  protected readonly isLoadingVillages = signal<boolean>(false);

  protected readonly villagers = signal<VillagerRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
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
        item.phoneNumber?.toLowerCase().includes(query) ||
        item.aadharNumber?.toLowerCase().includes(query) ||
        item.village?.name?.toLowerCase().includes(query) ||
        item.gramPanchayat?.name?.toLowerCase().includes(query),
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
    this.loadStateDropdown();
    this.loadVillagers();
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

  private loadSubDistrictDropdown(districtId: string): void {
    if (!districtId) {
      this.subDistrictsDdl.set([]);
      return;
    }
    this.isLoadingSubDistricts.set(true);
    this.commonService.getSubDistrictDropdown(districtId).subscribe({
      next: (res: any) => {
        this.isLoadingSubDistricts.set(false);
        const list = res?.body?.data;
        this.subDistrictsDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingSubDistricts.set(false);
        this.subDistrictsDdl.set([]);
      },
    });
  }

  private loadBlockDropdown(subDistrictId: string): void {
    if (!subDistrictId) {
      this.blocksDdl.set([]);
      return;
    }
    this.isLoadingBlocks.set(true);
    this.commonService.getBlockDropdown(subDistrictId).subscribe({
      next: (res: any) => {
        this.isLoadingBlocks.set(false);
        const list = res?.body?.data;
        this.blocksDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingBlocks.set(false);
        this.blocksDdl.set([]);
      },
    });
  }

  private loadGramPanchayatDropdown(blockId: string): void {
    if (!blockId) {
      this.gramPanchayatsDdl.set([]);
      return;
    }
    this.isLoadingGramPanchayats.set(true);
    this.commonService.getGramPanchayatDropdown(blockId).subscribe({
      next: (res: any) => {
        this.isLoadingGramPanchayats.set(false);
        const list = res?.body?.data;
        this.gramPanchayatsDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingGramPanchayats.set(false);
        this.gramPanchayatsDdl.set([]);
      },
    });
  }

  private loadVillageDropdown(filters: { blockId?: string; gramPanchayatId?: string }): void {
    if (!filters.blockId && !filters.gramPanchayatId) {
      this.villagesDdl.set([]);
      return;
    }
    this.isLoadingVillages.set(true);
    this.commonService.getVillageDropdown(filters).subscribe({
      next: (res: any) => {
        this.isLoadingVillages.set(false);
        const list = res?.body?.data;
        this.villagesDdl.set(
          Array.isArray(list) ? list.filter((item: any) => !item.is_deleted) : [],
        );
      },
      error: () => {
        this.isLoadingVillages.set(false);
        this.villagesDdl.set([]);
      },
    });
  }

  loadVillagers(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.villagerService
      .getVillagerList({
        stateId: this.selectedStateId() || undefined,
        districtId: this.selectedDistrictId() || undefined,
        subDistrictId: this.selectedSubDistrictId() || undefined,
        blockId: this.selectedBlockId() || undefined,
        gramPanchayatId: this.selectedGramPanchayatId() || undefined,
        villageId: this.selectedVillageId() || undefined,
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
            const msg = res?.error?.message || body?.message || 'Unable to fetch villager list.';
            this.errorMessage.set(msg);
            this.notification.error(msg);
          }
        },
        error: (err: any) => {
          this.isLoading.set(false);
          const msg = err?.error?.message || 'Failed to connect to villager service.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        },
      });
  }

  onStateChange(stateId: string): void {
    this.selectedStateId.set(stateId);
    this.selectedDistrictId.set('');
    this.selectedSubDistrictId.set('');
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.districtsDdl.set([]);
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.currentPage.set(1);
    this.loadDistrictDropdown(stateId);
    this.loadVillagers();
  }

  onDistrictChange(districtId: string): void {
    this.selectedDistrictId.set(districtId);
    this.selectedSubDistrictId.set('');
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.currentPage.set(1);
    this.loadSubDistrictDropdown(districtId);
    this.loadVillagers();
  }

  onSubDistrictChange(subDistrictId: string): void {
    this.selectedSubDistrictId.set(subDistrictId);
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.currentPage.set(1);
    this.loadBlockDropdown(subDistrictId);
    this.loadVillagers();
  }

  onBlockChange(blockId: string): void {
    this.selectedBlockId.set(blockId);
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.currentPage.set(1);
    this.loadGramPanchayatDropdown(blockId);
    this.loadVillageDropdown({ blockId: blockId || undefined });
    this.loadVillagers();
  }

  onGramPanchayatChange(gpId: string): void {
    this.selectedGramPanchayatId.set(gpId);
    this.selectedVillageId.set('');
    this.villagesDdl.set([]);
    this.currentPage.set(1);
    this.loadVillageDropdown({
      blockId: this.selectedBlockId() || undefined,
      gramPanchayatId: gpId || undefined,
    });
    this.loadVillagers();
  }

  onVillageChange(villageId: string): void {
    this.selectedVillageId.set(villageId);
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
    const initialState: ModalOptions<CreateVillager> = {
      initialState: {
        editData: value ? value : '',
        initialStateId: this.selectedStateId(),
        initialDistrictId: this.selectedDistrictId(),
        initialSubDistrictId: this.selectedSubDistrictId(),
        initialBlockId: this.selectedBlockId(),
        initialGramPanchayatId: this.selectedGramPanchayatId(),
        initialVillageId: this.selectedVillageId(),
        stateOptions: this.statesDdl(),
        districtOptions: this.districtsDdl(),
        subDistrictOptions: this.subDistrictsDdl(),
        blockOptions: this.blocksDdl(),
        gramPanchayatOptions: this.gramPanchayatsDdl(),
        villageOptions: this.villagesDdl(),
      },
    };
    this.modalRef = this.modalService.show(
      CreateVillager,
      Object.assign(initialState, {
        id: 'villager-modal',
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

  getOptionId(item: { id?: string; value?: string }): string {
    return item.id || item.value || '';
  }

  getStateName(item: StateDdlItem): string {
    return item.stateName || item.name || item.label || 'Unnamed State';
  }

  getDistrictName(item: DistrictDdlItem): string {
    return item.name || item.districtName || item.label || 'Unnamed District';
  }

  getBlockName(item: BlockDdlItem): string {
    return item.name || item.blockName || item.label || 'Unnamed Block';
  }

  getGpName(item: GramPanchayatDdlItem): string {
    return item.name || item.gramPanchayatName || item.label || 'Unnamed GP';
  }

  getVillageName(item: VillageDdlItem): string {
    return item.name || item.villageName || item.label || 'Unnamed Village';
  }
}
