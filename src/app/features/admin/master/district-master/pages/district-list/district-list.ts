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
  StateDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import {
  DistrictMasterService,
  DistrictRecord,
} from '../../service/district-master.service';
import { CreateDistrict } from '../create-district/create-district';

@Component({
  selector: 'app-district-list',
  imports: [CommonModule, DeleteConfirmation, GeoJsonMapModal, SearchableSelect],
  templateUrl: './district-list.html',
  styleUrl: './district-list.scss',
})
export class DistrictList implements OnInit, OnDestroy {
  private readonly districtService = inject(DistrictMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<CreateDistrict>;

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly selectedStateId = signal<string>('');
  protected readonly isLoadingStates = signal<boolean>(false);

  protected readonly districts = signal<DistrictRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  // Shared DeleteConfirmation state
  protected readonly districtToDelete = signal<DistrictRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);
  protected readonly mapPreviewDistrict = signal<DistrictRecord | null>(null);

  protected readonly selectedStateName = computed(() => {
    const match = this.statesDdl().find((s) => this.getStateId(s) === this.selectedStateId());
    if (match) return this.getStateName(match);
    const firstDistrictState = this.districts().find((d) => d.state)?.state?.stateName;
    return firstDistrictState || '';
  });

  protected readonly filteredDistricts = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.districts();

    return this.districts().filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        this.getDistrictCode(item).toLowerCase().includes(query) ||
        item.state?.stateName?.toLowerCase().includes(query),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredDistricts().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly paginatedDistricts = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return this.filteredDistricts().slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.filteredDistricts().length === 0) return 0;
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return (safePage - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.filteredDistricts().length),
  );

  ngOnInit(): void {
    const queryStateId = this.route.snapshot.queryParamMap.get('stateId');
    if (queryStateId) {
      this.selectedStateId.set(queryStateId);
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
          this.loadDistricts();
        }
      },
      error: () => {
        this.isLoadingStates.set(false);
      },
    });
  }

  loadDistricts(): void {
    const stateId = this.selectedStateId();
    if (!stateId) {
      this.districts.set([]);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.districtService.getDistrictList(stateId).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        const body = res?.body;

        if (body?.success && Array.isArray(body?.data)) {
          const activeList = (body.data as DistrictRecord[]).filter((item) => !item.is_deleted);
          this.districts.set(activeList);
          if (this.currentPage() > this.totalPages()) {
            this.currentPage.set(this.totalPages());
          }
        } else {
          const msg =
            res?.error?.message || body?.message || 'Unable to fetch district list at this time.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isLoading.set(false);
        const msg = err?.error?.message || 'Failed to connect to district service.';
        this.errorMessage.set(msg);
        this.notification.error(msg);
      },
    });
  }

  onStateChange(stateId: string): void {
    this.selectedStateId.set(stateId);
    this.errorMessage.set(null);
    this.currentPage.set(1);
    this.loadDistricts();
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

  openCreateModal(value?: DistrictRecord): void {
    const initialState: ModalOptions<CreateDistrict> = {
      initialState: {
        editData: value ? value : '',
        initialStateId: value?.stateId || this.selectedStateId(),
        stateOptions: this.statesDdl(),
      },
    };
    this.modalRef = this.modalService.show(
      CreateDistrict,
      Object.assign(initialState, {
        id: 'district-modal',
        class: 'modal-md modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.modalRef?.content?.mapdata.subscribe(() => {
      if (this.selectedStateId()) {
        this.loadDistricts();
      }
    });
  }

  onEditDistrict(item: DistrictRecord): void {
    this.openCreateModal(item);
  }

  openDeleteConfirm(item: DistrictRecord): void {
    this.districtToDelete.set(item);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
    this.districtToDelete.set(null);
  }

  confirmDeleteDistrict(): void {
    const target = this.districtToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.districtService.deleteDistrict(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200) {
          this.districtToDelete.set(null);
          this.notification.success(body?.message || 'District deleted successfully');
          this.loadDistricts();
        } else {
          this.notification.error(
            res?.error?.message || body?.message || 'Could not delete district',
          );
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete district.');
      },
    });
  }

  getDistrictCode(item: DistrictRecord | null | undefined): string {
    return item?.district_code ?? item?.districtCode ?? item?.code ?? '';
  }

  getStateId(item: StateDdlItem): string {
    return item.id || item.value || '';
  }

  getStateName(item: StateDdlItem): string {
    return item.stateName || item.name || item.label || '';
  }

  hasGeojson(item: DistrictRecord): boolean {
    return extractGeometriesFromAnyGeoJson(item.geojson).length > 0;
  }

  openMapModal(item: DistrictRecord): void {
    if (!this.hasGeojson(item)) return;
    this.mapPreviewDistrict.set(item);
  }

  closeMapModal(): void {
    this.mapPreviewDistrict.set(null);
  }

  normalizeTimestamp(value?: string): string {
    return value ? value.replace(' ', 'T') : '';
  }
}
