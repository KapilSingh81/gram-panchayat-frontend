import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DeleteConfirmation } from '../../../../../shared/components/delete-confirmation/delete-confirmation';
import { GeoJsonMapModal } from '../../../../../shared/components/geojson-map-modal/geojson-map-modal';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import { extractGeometriesFromAnyGeoJson } from '../../../../../shared/utils/geojson.utils';
import {
  CommonService,
  DistrictDdlItem,
  StateDdlItem,
  SubDistrictDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import { BlockMasterService, BlockRecord } from '../../service/block-master.service';
import { CreateBlock } from '../create-block/create-block';

@Component({
  selector: 'app-block-list',
  imports: [CommonModule, DeleteConfirmation, GeoJsonMapModal, SearchableSelect],
  templateUrl: './block-list.html',
  styleUrl: './block-list.scss',
})
export class BlockList implements OnInit, OnDestroy {
  private readonly blockService = inject(BlockMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<CreateBlock>;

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

  protected readonly blocks = signal<BlockRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  // Shared DeleteConfirmation state
  protected readonly blockToDelete = signal<BlockRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);
  protected readonly mapPreviewBlock = signal<BlockRecord | null>(null);

  protected readonly selectedStateName = computed(() => {
    const match = this.statesDdl().find((s) => this.getStateId(s) === this.selectedStateId());
    return match ? this.getStateName(match) : '';
  });

  protected readonly selectedDistrictName = computed(() => {
    const match = this.districtsDdl().find(
      (d) => this.getDistrictId(d) === this.selectedDistrictId(),
    );
    if (match) return this.getDistrictName(match);
    const firstBlockDistrict = this.blocks().find(
      (b) => b.subDistrict?.district || b.district,
    );
    return firstBlockDistrict?.subDistrict?.district?.name || firstBlockDistrict?.district?.name || '';
  });

  protected readonly selectedSubDistrictName = computed(() => {
    const match = this.subDistrictsDdl().find(
      (sd) => this.getSubDistrictId(sd) === this.selectedSubDistrictId(),
    );
    if (match) return this.getSubDistrictName(match);
    const firstBlockSubDistrict = this.blocks().find((b) => b.subDistrict)?.subDistrict?.name;
    return firstBlockSubDistrict || '';
  });

  protected readonly filteredBlocks = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.blocks();

    return this.blocks().filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        this.getBlockCode(item).toLowerCase().includes(query) ||
        item.subDistrict?.name?.toLowerCase().includes(query) ||
        item.district?.name?.toLowerCase().includes(query),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredBlocks().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly paginatedBlocks = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return this.filteredBlocks().slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.filteredBlocks().length === 0) return 0;
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return (safePage - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.filteredBlocks().length),
  );

  ngOnInit(): void {
    const queryStateId = this.route.snapshot.queryParamMap.get('stateId');
    const queryDistrictId = this.route.snapshot.queryParamMap.get('districtId');
    const querySubDistrictId = this.route.snapshot.queryParamMap.get('subDistrictId');
    if (queryStateId) {
      this.selectedStateId.set(queryStateId);
    }
    if (queryDistrictId) {
      this.selectedDistrictId.set(queryDistrictId);
    }
    if (querySubDistrictId) {
      this.selectedSubDistrictId.set(querySubDistrictId);
    }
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
      this.blocks.set([]);
      return;
    }

    this.isLoadingDistricts.set(true);
    this.commonService.getDistrictDropdown(stateId).subscribe({
      next: (res: any) => {
        this.isLoadingDistricts.set(false);
        const list = res?.body?.data;
        this.districtsDdl.set(Array.isArray(list) ? list : []);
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
      this.blocks.set([]);
      return;
    }

    this.isLoadingSubDistricts.set(true);
    this.commonService.getSubDistrictDropdown(districtId).subscribe({
      next: (res: any) => {
        this.isLoadingSubDistricts.set(false);
        const list = res?.body?.data;
        this.subDistrictsDdl.set(Array.isArray(list) ? list : []);
        if (this.selectedSubDistrictId()) {
          this.loadBlocks();
        }
      },
      error: () => {
        this.isLoadingSubDistricts.set(false);
        this.subDistrictsDdl.set([]);
      },
    });
  }

  loadBlocks(): void {
    const subDistrictId = this.selectedSubDistrictId();
    if (!subDistrictId) {
      this.blocks.set([]);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.blockService.getBlockList(subDistrictId).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        const body = res?.body;

        if (body?.success && Array.isArray(body?.data)) {
          const activeList = (body.data as BlockRecord[]).filter((item) => !item.is_deleted);
          this.blocks.set(activeList);
          if (this.currentPage() > this.totalPages()) {
            this.currentPage.set(this.totalPages());
          }
        } else {
          const msg =
            res?.error?.message || body?.message || 'Unable to fetch block list at this time.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isLoading.set(false);
        const msg = err?.error?.message || 'Failed to connect to block service.';
        this.errorMessage.set(msg);
        this.notification.error(msg);
      },
    });
  }

  onStateChange(stateId: string): void {
    this.selectedStateId.set(stateId);
    this.selectedDistrictId.set('');
    this.selectedSubDistrictId.set('');
    this.subDistrictsDdl.set([]);
    this.blocks.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadDistrictDropdown(stateId);
  }

  onDistrictChange(districtId: string): void {
    this.selectedDistrictId.set(districtId);
    this.selectedSubDistrictId.set('');
    this.blocks.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadSubDistrictDropdown(districtId);
  }

  onSubDistrictChange(subDistrictId: string): void {
    this.selectedSubDistrictId.set(subDistrictId);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadBlocks();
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

  openCreateModal(value?: BlockRecord): void {
    const initialState: ModalOptions<CreateBlock> = {
      initialState: {
        editData: value ? value : '',
        initialStateId:
          value?.subDistrict?.district?.stateId || value?.district?.stateId || this.selectedStateId(),
        initialDistrictId:
          value?.subDistrict?.districtId || value?.districtId || this.selectedDistrictId(),
        initialSubDistrictId: value?.subDistrictId || this.selectedSubDistrictId(),
        stateOptions: this.statesDdl(),
        districtOptions: this.districtsDdl(),
        subDistrictOptions: this.subDistrictsDdl(),
      },
    };
    this.modalRef = this.modalService.show(
      CreateBlock,
      Object.assign(initialState, {
        id: 'block-modal',
        class: 'modal-md modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.modalRef?.content?.mapdata.subscribe(() => {
      if (this.selectedSubDistrictId()) {
        this.loadBlocks();
      }
    });
  }

  onEditBlock(item: BlockRecord): void {
    this.openCreateModal(item);
  }

  openDeleteConfirm(item: BlockRecord): void {
    this.blockToDelete.set(item);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
    this.blockToDelete.set(null);
  }

  confirmDeleteBlock(): void {
    const target = this.blockToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.blockService.deleteBlock(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200) {
          this.blockToDelete.set(null);
          this.notification.success(body?.message || 'Block deleted successfully');
          this.loadBlocks();
        } else {
          this.notification.error(
            res?.error?.message || body?.message || 'Could not delete block',
          );
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete block.');
      },
    });
  }

  getBlockCode(item: BlockRecord | null | undefined): string {
    return item?.block_code ?? item?.blockCode ?? item?.code ?? '';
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

  getSubDistrictId(item: SubDistrictDdlItem): string {
    return item.id || item.value || '';
  }

  getSubDistrictName(item: SubDistrictDdlItem): string {
    return item.name || item.subDistrictName || item.label || '';
  }

  hasGeojson(item: BlockRecord): boolean {
    return extractGeometriesFromAnyGeoJson(item.geojson).length > 0;
  }

  openMapModal(item: BlockRecord): void {
    if (!this.hasGeojson(item)) return;
    this.mapPreviewBlock.set(item);
  }

  closeMapModal(): void {
    this.mapPreviewBlock.set(null);
  }

  normalizeTimestamp(value?: string): string {
    return value ? value.replace(' ', 'T') : '';
  }
}
