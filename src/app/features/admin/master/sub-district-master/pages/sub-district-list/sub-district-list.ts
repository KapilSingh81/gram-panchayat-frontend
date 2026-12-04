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
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import {
  SubDistrictMasterService,
  SubDistrictRecord,
} from '../../service/sub-district-master.service';
import { CreateSubDistrict } from '../create-sub-district/create-sub-district';

@Component({
  selector: 'app-sub-district-list',
  imports: [CommonModule, DeleteConfirmation, GeoJsonMapModal, SearchableSelect],
  templateUrl: './sub-district-list.html',
  styleUrl: './sub-district-list.scss',
})
export class SubDistrictList implements OnInit, OnDestroy {
  private readonly subDistrictService = inject(SubDistrictMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<CreateSubDistrict>;

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly selectedStateId = signal<string>('');
  protected readonly isLoadingStates = signal<boolean>(false);

  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly selectedDistrictId = signal<string>('');
  protected readonly isLoadingDistricts = signal<boolean>(false);

  protected readonly subDistricts = signal<SubDistrictRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  // Shared DeleteConfirmation state
  protected readonly subDistrictToDelete = signal<SubDistrictRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);
  protected readonly mapPreviewSubDistrict = signal<SubDistrictRecord | null>(null);

  protected readonly selectedStateName = computed(() => {
    const match = this.statesDdl().find((s) => this.getStateId(s) === this.selectedStateId());
    return match ? this.getStateName(match) : '';
  });

  protected readonly selectedDistrictName = computed(() => {
    const match = this.districtsDdl().find(
      (d) => this.getDistrictId(d) === this.selectedDistrictId(),
    );
    if (match) return this.getDistrictName(match);
    const firstDistrict = this.subDistricts().find((sd) => sd.district)?.district?.name;
    return firstDistrict || '';
  });

  protected readonly filteredSubDistricts = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.subDistricts();

    return this.subDistricts().filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        this.getSubDistrictCode(item).toLowerCase().includes(query) ||
        item.district?.name?.toLowerCase().includes(query),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredSubDistricts().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly paginatedSubDistricts = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return this.filteredSubDistricts().slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.filteredSubDistricts().length === 0) return 0;
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return (safePage - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.filteredSubDistricts().length),
  );

  ngOnInit(): void {
    const queryStateId = this.route.snapshot.queryParamMap.get('stateId');
    const queryDistrictId = this.route.snapshot.queryParamMap.get('districtId');
    if (queryStateId) {
      this.selectedStateId.set(queryStateId);
    }
    if (queryDistrictId) {
      this.selectedDistrictId.set(queryDistrictId);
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
      this.subDistricts.set([]);
      return;
    }

    this.isLoadingDistricts.set(true);
    this.commonService.getDistrictDropdown(stateId).subscribe({
      next: (res: any) => {
        this.isLoadingDistricts.set(false);
        const list = res?.body?.data;
        this.districtsDdl.set(Array.isArray(list) ? list : []);
        if (this.selectedDistrictId()) {
          this.loadSubDistricts();
        }
      },
      error: () => {
        this.isLoadingDistricts.set(false);
        this.districtsDdl.set([]);
      },
    });
  }

  loadSubDistricts(): void {
    const districtId = this.selectedDistrictId();
    if (!districtId) {
      this.subDistricts.set([]);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.subDistrictService.getSubDistrictList(districtId).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        const body = res?.body;

        if (body?.success && Array.isArray(body?.data)) {
          const activeList = (body.data as SubDistrictRecord[]).filter(
            (item) => !item.is_deleted,
          );
          this.subDistricts.set(activeList);
          if (this.currentPage() > this.totalPages()) {
            this.currentPage.set(this.totalPages());
          }
        } else {
          const msg =
            res?.error?.message ||
            body?.message ||
            'Unable to fetch sub-district list at this time.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isLoading.set(false);
        const msg = err?.error?.message || 'Failed to connect to sub-district service.';
        this.errorMessage.set(msg);
        this.notification.error(msg);
      },
    });
  }

  onStateChange(stateId: string): void {
    this.selectedStateId.set(stateId);
    this.selectedDistrictId.set('');
    this.subDistricts.set([]);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadDistrictDropdown(stateId);
  }

  onDistrictChange(districtId: string): void {
    this.selectedDistrictId.set(districtId);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadSubDistricts();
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

  openCreateModal(value?: SubDistrictRecord): void {
    const initialState: ModalOptions<CreateSubDistrict> = {
      initialState: {
        editData: value ? value : '',
        initialStateId: value?.district?.stateId || this.selectedStateId(),
        initialDistrictId: value?.districtId || this.selectedDistrictId(),
        stateOptions: this.statesDdl(),
        districtOptions: this.districtsDdl(),
      },
    };
    this.modalRef = this.modalService.show(
      CreateSubDistrict,
      Object.assign(initialState, {
        id: 'sub-district-modal',
        class: 'modal-md modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.modalRef?.content?.mapdata.subscribe(() => {
      if (this.selectedDistrictId()) {
        this.loadSubDistricts();
      }
    });
  }

  onEditSubDistrict(item: SubDistrictRecord): void {
    this.openCreateModal(item);
  }

  openDeleteConfirm(item: SubDistrictRecord): void {
    this.subDistrictToDelete.set(item);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
    this.subDistrictToDelete.set(null);
  }

  confirmDeleteSubDistrict(): void {
    const target = this.subDistrictToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.subDistrictService.deleteSubDistrict(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200) {
          this.subDistrictToDelete.set(null);
          this.notification.success(body?.message || 'Sub-District deleted successfully');
          this.loadSubDistricts();
        } else {
          this.notification.error(
            res?.error?.message || body?.message || 'Could not delete sub-district',
          );
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete sub-district.');
      },
    });
  }

  getSubDistrictCode(item: SubDistrictRecord | null | undefined): string {
    return item?.sub_district_code ?? item?.subDistrictCode ?? item?.code ?? '';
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

  hasGeojson(item: SubDistrictRecord): boolean {
    return extractGeometriesFromAnyGeoJson(item.geojson).length > 0;
  }

  openMapModal(item: SubDistrictRecord): void {
    if (!this.hasGeojson(item)) return;
    this.mapPreviewSubDistrict.set(item);
  }

  closeMapModal(): void {
    this.mapPreviewSubDistrict.set(null);
  }
}
