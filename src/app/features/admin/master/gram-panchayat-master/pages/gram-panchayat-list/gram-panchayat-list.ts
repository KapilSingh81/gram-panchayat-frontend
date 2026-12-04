import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DeleteConfirmation } from '../../../../../shared/components/delete-confirmation/delete-confirmation';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import {
  BlockDdlItem,
  CommonService,
  DistrictDdlItem,
  StateDdlItem,
  SubDistrictDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import {
  GramPanchayatMasterService,
  GramPanchayatRecord,
} from '../../service/gram-panchayat-master.service';
import { CreateGramPanchayat } from '../create-gram-panchayat/create-gram-panchayat';

@Component({
  selector: 'app-gram-panchayat-list',
  imports: [CommonModule, DeleteConfirmation, SearchableSelect],
  templateUrl: './gram-panchayat-list.html',
  styleUrl: './gram-panchayat-list.scss',
})
export class GramPanchayatList implements OnInit, OnDestroy {
  private readonly gpService = inject(GramPanchayatMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<CreateGramPanchayat>;

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly selectedStateId = signal<string>('');
  protected readonly isLoadingStates = signal<boolean>(false);

  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly selectedDistrictId = signal<string>('');
  protected readonly isLoadingDistricts = signal<boolean>(false);

  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly selectedSubDistrictId = signal<string>('');
  protected readonly isLoadingSubDistricts = signal<boolean>(false);

  protected readonly blocksDdl = signal<BlockDdlItem[]>([]);
  protected readonly selectedBlockId = signal<string>('');
  protected readonly isLoadingBlocks = signal<boolean>(false);

  protected readonly gramPanchayats = signal<GramPanchayatRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  // Shared DeleteConfirmation state
  protected readonly gpToDelete = signal<GramPanchayatRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);

  protected readonly selectedDistrictName = computed(() => {
    const match = this.districtsDdl().find(
      (d) => this.getDistrictId(d) === this.selectedDistrictId(),
    );
    return match ? this.getDistrictName(match) : '';
  });

  protected readonly selectedBlockName = computed(() => {
    const match = this.blocksDdl().find((b) => this.getBlockId(b) === this.selectedBlockId());
    if (match) return this.getBlockName(match);
    const firstGpBlock = this.gramPanchayats().find((gp) => gp.block)?.block?.name;
    return firstGpBlock || '';
  });

  protected readonly filteredGramPanchayats = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.gramPanchayats();

    return this.gramPanchayats().filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.block?.name?.toLowerCase().includes(query),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredGramPanchayats().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly paginatedGramPanchayats = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return this.filteredGramPanchayats().slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.filteredGramPanchayats().length === 0) return 0;
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return (safePage - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.filteredGramPanchayats().length),
  );

  ngOnInit(): void {
    const queryStateId = this.route.snapshot.queryParamMap.get('stateId');
    const queryDistrictId = this.route.snapshot.queryParamMap.get('districtId');
    const querySubDistrictId = this.route.snapshot.queryParamMap.get('subDistrictId');
    const queryBlockId = this.route.snapshot.queryParamMap.get('blockId');
    if (queryStateId) this.selectedStateId.set(queryStateId);
    if (queryDistrictId) this.selectedDistrictId.set(queryDistrictId);
    if (querySubDistrictId) this.selectedSubDistrictId.set(querySubDistrictId);
    if (queryBlockId) this.selectedBlockId.set(queryBlockId);

    this.loadStateDropdown();
  }

  ngOnDestroy(): void {
    this.modalRef?.hide();
  }

  loadStateDropdown(): void {
    this.isLoadingStates.set(true);
    this.commonService.getStateDropdown(this.defaultCountryId).subscribe({
      next: (res: any) => {
        this.isLoadingStates.set(false);
        const list = res?.body?.data;
        if (Array.isArray(list)) {
          this.statesDdl.set(list);
        }
        if (this.selectedStateId()) {
          this.loadDistrictDropdown(this.selectedStateId());
        }
      },
      error: () => {
        this.isLoadingStates.set(false);
      },
    });
  }

  loadDistrictDropdown(stateId: string): void {
    if (!stateId) {
      this.districtsDdl.set([]);
      this.selectedDistrictId.set('');
      this.subDistrictsDdl.set([]);
      this.selectedSubDistrictId.set('');
      this.blocksDdl.set([]);
      this.selectedBlockId.set('');
      this.gramPanchayats.set([]);
      return;
    }

    this.isLoadingDistricts.set(true);
    this.commonService.getDistrictDropdown(stateId).subscribe({
      next: (res: any) => {
        this.isLoadingDistricts.set(false);
        const list = res?.body?.data;
        if (Array.isArray(list)) {
          this.districtsDdl.set(list);
        } else {
          this.districtsDdl.set([]);
        }
        if (this.selectedDistrictId()) {
          this.loadSubDistrictDropdown(this.selectedDistrictId());
        }
      },
      error: () => {
        this.isLoadingDistricts.set(false);
        this.districtsDdl.set([]);
      },
    });
  }

  loadSubDistrictDropdown(districtId: string): void {
    if (!districtId) {
      this.subDistrictsDdl.set([]);
      this.selectedSubDistrictId.set('');
      this.blocksDdl.set([]);
      this.selectedBlockId.set('');
      this.gramPanchayats.set([]);
      return;
    }

    this.isLoadingSubDistricts.set(true);
    this.commonService.getSubDistrictDropdown(districtId).subscribe({
      next: (res: any) => {
        this.isLoadingSubDistricts.set(false);
        const list = res?.body?.data;
        this.subDistrictsDdl.set(Array.isArray(list) ? list : []);
        if (this.selectedSubDistrictId()) {
          this.loadBlockDropdown(this.selectedSubDistrictId());
        }
      },
      error: () => {
        this.isLoadingSubDistricts.set(false);
        this.subDistrictsDdl.set([]);
      },
    });
  }

  loadBlockDropdown(subDistrictId: string): void {
    if (!subDistrictId) {
      this.blocksDdl.set([]);
      this.selectedBlockId.set('');
      this.gramPanchayats.set([]);
      return;
    }

    this.isLoadingBlocks.set(true);
    this.commonService.getBlockDropdown(subDistrictId).subscribe({
      next: (res: any) => {
        this.isLoadingBlocks.set(false);
        const list = res?.body?.data;
        if (Array.isArray(list)) {
          this.blocksDdl.set(list);
        } else {
          this.blocksDdl.set([]);
        }
        if (this.selectedBlockId()) {
          this.loadGramPanchayats();
        }
      },
      error: () => {
        this.isLoadingBlocks.set(false);
        this.blocksDdl.set([]);
      },
    });
  }

  loadGramPanchayats(): void {
    const blockId = this.selectedBlockId();
    if (!blockId) {
      this.gramPanchayats.set([]);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.gpService.getGramPanchayatList(blockId).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        const body = res?.body;

        if (body?.success && Array.isArray(body?.data)) {
          const activeList = (body.data as GramPanchayatRecord[]).filter(
            (item) => !item.is_deleted,
          );
          this.gramPanchayats.set(activeList);
          if (this.currentPage() > this.totalPages()) {
            this.currentPage.set(this.totalPages());
          }
        } else {
          const msg =
            res?.error?.message ||
            body?.message ||
            'Unable to fetch Gram Panchayat list at this time.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isLoading.set(false);
        const msg = err?.error?.message || 'Failed to connect to Gram Panchayat service.';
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
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayats.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadDistrictDropdown(stateId);
  }

  onDistrictChange(districtId: string): void {
    this.selectedDistrictId.set(districtId);
    this.selectedSubDistrictId.set('');
    this.selectedBlockId.set('');
    this.blocksDdl.set([]);
    this.gramPanchayats.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadSubDistrictDropdown(districtId);
  }

  onSubDistrictChange(subDistrictId: string): void {
    this.selectedSubDistrictId.set(subDistrictId);
    this.selectedBlockId.set('');
    this.gramPanchayats.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadBlockDropdown(subDistrictId);
  }

  onBlockChange(blockId: string): void {
    this.selectedBlockId.set(blockId);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadGramPanchayats();
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
  }

  onPageSizeChange(value: string): void {
    const parsed = Number(value) || 10;
    this.pageSize.set(parsed);
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
  }

  openCreateModal(value?: GramPanchayatRecord): void {
    const initialState: ModalOptions<CreateGramPanchayat> = {
      initialState: {
        editData: value ? value : '',
        initialStateId: this.selectedStateId(),
        initialDistrictId:
          value?.block?.subDistrict?.districtId || value?.block?.districtId || this.selectedDistrictId(),
        initialSubDistrictId: value?.block?.subDistrictId || this.selectedSubDistrictId(),
        initialBlockId: value?.blockId || this.selectedBlockId(),
        stateOptions: this.statesDdl(),
        districtOptions: this.districtsDdl(),
        subDistrictOptions: this.subDistrictsDdl(),
        blockOptions: this.blocksDdl(),
      },
    };
    this.modalRef = this.modalService.show(
      CreateGramPanchayat,
      Object.assign(initialState, {
        id: 'gram-panchayat-modal',
        class: 'modal-md modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.modalRef?.content?.mapdata.subscribe(() => {
      if (this.selectedBlockId()) {
        this.loadGramPanchayats();
      }
    });
  }

  onEditGramPanchayat(item: GramPanchayatRecord): void {
    this.openCreateModal(item);
  }

  openDeleteConfirm(item: GramPanchayatRecord): void {
    this.gpToDelete.set(item);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
    this.gpToDelete.set(null);
  }

  confirmDeleteGramPanchayat(): void {
    const target = this.gpToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.gpService.deleteGramPanchayat(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200) {
          this.gpToDelete.set(null);
          this.notification.success(body?.message || 'Gram Panchayat deleted successfully');
          this.loadGramPanchayats();
        } else {
          this.notification.error(
            res?.error?.message || body?.message || 'Could not delete Gram Panchayat',
          );
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete Gram Panchayat.');
      },
    });
  }

  getStateId(item: StateDdlItem): string {
    return item.id || item.value || '';
  }

  getStateName(item: StateDdlItem): string {
    return item.stateName || item.name || item.label || '';
  }

  getDistrictId(item: DistrictDdlItem): string {
    return item.id || item.value || '';
  }

  getDistrictName(item: DistrictDdlItem): string {
    return item.name || item.districtName || item.label || '';
  }

  getBlockId(item: BlockDdlItem): string {
    return item.id || item.value || '';
  }

  getBlockName(item: BlockDdlItem): string {
    return item.name || item.blockName || item.label || '';
  }

  normalizeTimestamp(value?: string): string {
    return value ? value.replace(' ', 'T') : '';
  }
}
