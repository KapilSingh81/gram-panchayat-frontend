import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DeleteConfirmation } from '../../../../../shared/components/delete-confirmation/delete-confirmation';
import { GeoJsonMapModal } from '../../../../../shared/components/geojson-map-modal/geojson-map-modal';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import { extractGeometriesFromAnyGeoJson } from '../../../../../shared/utils/geojson.utils';
import {
  BlockDdlItem,
  CommonService,
  DistrictDdlItem,
  GramPanchayatDdlItem,
  StateDdlItem,
  SubDistrictDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import { VillageMasterService, VillageRecord } from '../../service/village-master.service';
import { CreateVillage } from '../create-village/create-village';

@Component({
  selector: 'app-village-list',
  imports: [CommonModule, DeleteConfirmation, GeoJsonMapModal, SearchableSelect],
  templateUrl: './village-list.html',
  styleUrl: './village-list.scss',
})
export class VillageList implements OnInit, OnDestroy {
  private readonly villageService = inject(VillageMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<CreateVillage>;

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

  protected readonly gramPanchayatsDdl = signal<GramPanchayatDdlItem[]>([]);
  protected readonly selectedGramPanchayatId = signal<string>('');
  protected readonly isLoadingGramPanchayats = signal<boolean>(false);

  protected readonly villages = signal<VillageRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  // Shared DeleteConfirmation state
  protected readonly villageToDelete = signal<VillageRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);
  protected readonly mapPreviewVillage = signal<VillageRecord | null>(null);

  protected readonly selectedBlockName = computed(() => {
    const match = this.blocksDdl().find((b) => this.getBlockId(b) === this.selectedBlockId());
    return match ? this.getBlockName(match) : '';
  });

  protected readonly selectedGramPanchayatName = computed(() => {
    const match = this.gramPanchayatsDdl().find(
      (gp) => this.getGramPanchayatId(gp) === this.selectedGramPanchayatId(),
    );
    if (match) return this.getGramPanchayatName(match);
    const firstGp = this.villages().find((v) => v.gramPanchayat)?.gramPanchayat?.name;
    return firstGp || '';
  });

  protected readonly filteredVillages = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.villages();

    return this.villages().filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        this.getVillageCode(item).toLowerCase().includes(query) ||
        item.gramPanchayat?.name?.toLowerCase().includes(query) ||
        item.block?.name?.toLowerCase().includes(query) ||
        item.crops?.some((crop) => crop.toLowerCase().includes(query)) ||
        item.diseases?.some((disease) => disease.toLowerCase().includes(query)),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredVillages().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly paginatedVillages = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return this.filteredVillages().slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.filteredVillages().length === 0) return 0;
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return (safePage - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.filteredVillages().length),
  );

  ngOnInit(): void {
    const queryStateId = this.route.snapshot.queryParamMap.get('stateId');
    const queryDistrictId = this.route.snapshot.queryParamMap.get('districtId');
    const querySubDistrictId = this.route.snapshot.queryParamMap.get('subDistrictId');
    const queryBlockId = this.route.snapshot.queryParamMap.get('blockId');
    const queryGpId = this.route.snapshot.queryParamMap.get('gramPanchayatId');
    if (queryStateId) this.selectedStateId.set(queryStateId);
    if (queryDistrictId) this.selectedDistrictId.set(queryDistrictId);
    if (querySubDistrictId) this.selectedSubDistrictId.set(querySubDistrictId);
    if (queryBlockId) this.selectedBlockId.set(queryBlockId);
    if (queryGpId) this.selectedGramPanchayatId.set(queryGpId);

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
      this.gramPanchayatsDdl.set([]);
      this.selectedGramPanchayatId.set('');
      this.villages.set([]);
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
      this.blocksDdl.set([]);
      this.selectedBlockId.set('');
      this.gramPanchayatsDdl.set([]);
      this.selectedGramPanchayatId.set('');
      this.villages.set([]);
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
      this.gramPanchayatsDdl.set([]);
      this.selectedGramPanchayatId.set('');
      this.villages.set([]);
      return;
    }

    this.isLoadingBlocks.set(true);
    this.commonService.getBlockDropdown(subDistrictId).subscribe({
      next: (res: any) => {
        this.isLoadingBlocks.set(false);
        const list = res?.body?.data;
        this.blocksDdl.set(Array.isArray(list) ? list : []);
        if (this.selectedBlockId()) {
          this.loadGramPanchayatDropdown(this.selectedBlockId());
          if (!this.selectedGramPanchayatId()) {
            this.loadVillages();
          }
        }
      },
      error: () => {
        this.isLoadingBlocks.set(false);
        this.blocksDdl.set([]);
      },
    });
  }

  loadGramPanchayatDropdown(blockId: string): void {
    if (!blockId) {
      this.gramPanchayatsDdl.set([]);
      this.selectedGramPanchayatId.set('');
      this.villages.set([]);
      return;
    }

    this.isLoadingGramPanchayats.set(true);
    this.commonService.getGramPanchayatDropdown(blockId).subscribe({
      next: (res: any) => {
        this.isLoadingGramPanchayats.set(false);
        const list = res?.body?.data;
        this.gramPanchayatsDdl.set(Array.isArray(list) ? list : []);
        if (this.selectedGramPanchayatId()) {
          this.loadVillages();
        }
      },
      error: () => {
        this.isLoadingGramPanchayats.set(false);
        this.gramPanchayatsDdl.set([]);
      },
    });
  }

  loadVillages(): void {
    const blockId = this.selectedBlockId();
    const gpId = this.selectedGramPanchayatId();
    if (!blockId && !gpId) {
      this.villages.set([]);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.villageService
      .getVillageList({
        blockId: blockId || undefined,
        gramPanchayatId: gpId || undefined,
      })
      .subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        const body = res?.body;

        if (body?.success && Array.isArray(body?.data)) {
          const activeList = (body.data as VillageRecord[]).filter((item) => !item.is_deleted);
          this.villages.set(activeList);
          if (this.currentPage() > this.totalPages()) {
            this.currentPage.set(this.totalPages());
          }
        } else {
          const msg =
            res?.error?.message || body?.message || 'Unable to fetch village list at this time.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isLoading.set(false);
        const msg = err?.error?.message || 'Failed to connect to village service.';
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
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villages.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadDistrictDropdown(stateId);
  }

  onDistrictChange(districtId: string): void {
    this.selectedDistrictId.set(districtId);
    this.selectedSubDistrictId.set('');
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villages.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadSubDistrictDropdown(districtId);
  }

  onSubDistrictChange(subDistrictId: string): void {
    this.selectedSubDistrictId.set(subDistrictId);
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.gramPanchayatsDdl.set([]);
    this.villages.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadBlockDropdown(subDistrictId);
  }

  onBlockChange(blockId: string): void {
    this.selectedBlockId.set(blockId);
    this.selectedGramPanchayatId.set('');
    this.villages.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadGramPanchayatDropdown(blockId);
    this.loadVillages();
  }

  onGramPanchayatChange(gpId: string): void {
    this.selectedGramPanchayatId.set(gpId);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadVillages();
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

  openCreateModal(value?: VillageRecord): void {
    const initialState: ModalOptions<CreateVillage> = {
      initialState: {
        editData: value ? value : '',
        initialStateId: this.selectedStateId(),
        initialDistrictId: this.selectedDistrictId(),
        initialSubDistrictId:
          value?.block?.subDistrictId || value?.gramPanchayat?.block?.subDistrictId || this.selectedSubDistrictId(),
        initialBlockId:
          value?.blockId || value?.gramPanchayat?.blockId || value?.block?.id || this.selectedBlockId(),
        initialGramPanchayatId: value
          ? (value.gramPanchayatId ?? '')
          : this.selectedGramPanchayatId(),
        stateOptions: this.statesDdl(),
        districtOptions: this.districtsDdl(),
        subDistrictOptions: this.subDistrictsDdl(),
        blockOptions: this.blocksDdl(),
        gramPanchayatOptions: this.gramPanchayatsDdl(),
      },
    };
    this.modalRef = this.modalService.show(
      CreateVillage,
      Object.assign(initialState, {
        id: 'village-modal',
        class: 'modal-lg modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.modalRef?.content?.mapdata.subscribe(() => {
      if (this.selectedBlockId() || this.selectedGramPanchayatId()) {
        this.loadVillages();
      }
    });
  }

  onEditVillage(item: VillageRecord): void {
    this.openCreateModal(item);
  }

  hasGeojson(item: VillageRecord): boolean {
    return extractGeometriesFromAnyGeoJson(item.geojson).length > 0;
  }

  openMapModal(item: VillageRecord): void {
    if (!this.hasGeojson(item)) return;
    this.mapPreviewVillage.set(item);
  }

  closeMapModal(): void {
    this.mapPreviewVillage.set(null);
  }

  openDeleteConfirm(item: VillageRecord): void {
    this.villageToDelete.set(item);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
    this.villageToDelete.set(null);
  }

  confirmDeleteVillage(): void {
    const target = this.villageToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.villageService.deleteVillage(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200) {
          this.villageToDelete.set(null);
          this.notification.success(body?.message || 'Village deleted successfully');
          this.loadVillages();
        } else {
          this.notification.error(
            res?.error?.message || body?.message || 'Could not delete village',
          );
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete village.');
      },
    });
  }

  getVillageCode(item: VillageRecord | null | undefined): string {
    return item?.village_code ?? item?.villageCode ?? item?.code ?? '';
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

  getGramPanchayatId(item: GramPanchayatDdlItem): string {
    return item.id || item.value || '';
  }

  getGramPanchayatName(item: GramPanchayatDdlItem): string {
    return item.name || item.gramPanchayatName || item.label || '';
  }

  normalizeTimestamp(value?: string): string {
    return value ? value.replace(' ', 'T') : '';
  }
}
