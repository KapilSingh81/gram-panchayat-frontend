import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BsModalRef, BsModalService, ModalOptions } from 'ngx-bootstrap/modal';
import { DeleteConfirmation } from '../../../../../shared/components/delete-confirmation/delete-confirmation';
import { GeoJsonMapModal } from '../../../../../shared/components/geojson-map-modal/geojson-map-modal';
import { extractGeometriesFromAnyGeoJson } from '../../../../../shared/utils/geojson.utils';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import { StateMasterService, StateRecord } from '../../service/state-master.service';
import { CreateState } from '../create-state/create-state';

@Component({
  selector: 'app-state-list',
  imports: [CommonModule, DeleteConfirmation, GeoJsonMapModal],
  templateUrl: './state-list.html',
  styleUrl: './state-list.scss',
})
export class StateList implements OnInit, OnDestroy {
  private readonly stateMasterService = inject(StateMasterService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly modalService = inject(BsModalService);

  private modalRef?: BsModalRef<CreateState>;

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly countryId = signal<string>(this.defaultCountryId);
  protected readonly states = signal<StateRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly searchQuery = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);

  // Shared DeleteConfirmation state
  protected readonly stateToDelete = signal<StateRecord | null>(null);
  protected readonly isDeleting = signal<boolean>(false);
  protected readonly mapPreviewState = signal<StateRecord | null>(null);

  protected readonly countryLabel = computed(() => {
    const withCountry = this.states().find((item) => item.country);
    if (!withCountry?.country) return 'India (IN)';
    return `${withCountry.country.name} (${withCountry.country.countryCode})`;
  });

  protected readonly filteredStates = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.states();

    return this.states().filter(
      (item) =>
        item.stateName.toLowerCase().includes(query) ||
        this.getStateCode(item).toLowerCase().includes(query) ||
        item.country?.name?.toLowerCase().includes(query) ||
        item.country?.countryCode?.toLowerCase().includes(query),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredStates().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly paginatedStates = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize();
    return this.filteredStates().slice(start, start + this.pageSize());
  });

  protected readonly pageStartIndex = computed(() => {
    if (this.filteredStates().length === 0) return 0;
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return (safePage - 1) * this.pageSize() + 1;
  });

  protected readonly pageEndIndex = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.filteredStates().length),
  );

  ngOnInit(): void {
    const queryCountryId = this.route.snapshot.queryParamMap.get('countryId');
    if (queryCountryId) {
      this.countryId.set(queryCountryId);
    }
    this.loadStates();
  }

  ngOnDestroy(): void {
    this.modalRef?.hide();
  }

  loadStates(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.stateMasterService.getStateList(this.countryId()).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        const body = res?.body;

        if (body?.success && Array.isArray(body?.data)) {
          const activeList = (body.data as StateRecord[]).filter((item) => !item.is_deleted);
          this.states.set(activeList);
          if (this.currentPage() > this.totalPages()) {
            this.currentPage.set(this.totalPages());
          }
        } else {
          const msg =
            res?.error?.message || body?.message || 'Unable to fetch state list at this time.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isLoading.set(false);
        const msg = err?.error?.message || 'Failed to connect to state service.';
        this.errorMessage.set(msg);
        this.notification.error(msg);
      },
    });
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

  openCreateModal(value?: StateRecord): void {
    const initialState: ModalOptions<CreateState> = {
      initialState: {
        editData: value ? value : '',
        initialCountryId: this.countryId(),
        initialCountryLabel: this.countryLabel(),
      },
    };
    this.modalRef = this.modalService.show(
      CreateState,
      Object.assign(initialState, {
        id: 'state-modal',
        class: 'modal-md modal-dialog-centered gp-bootstrap-modal',
        backdrop: 'static' as const,
        keyboard: true,
      }),
    );
    this.modalRef?.content?.mapdata.subscribe(() => {
      this.loadStates();
    });
  }

  onEditState(item: StateRecord): void {
    this.openCreateModal(item);
  }

  hasGeojson(item: StateRecord): boolean {
    return extractGeometriesFromAnyGeoJson(item.geojson).length > 0;
  }

  openMapModal(item: StateRecord): void {
    if (!this.hasGeojson(item)) return;
    this.mapPreviewState.set(item);
  }

  closeMapModal(): void {
    this.mapPreviewState.set(null);
  }

  openDeleteConfirm(item: StateRecord): void {
    this.stateToDelete.set(item);
  }

  closeDeleteConfirm(): void {
    if (this.isDeleting()) return;
    this.stateToDelete.set(null);
  }

  confirmDeleteState(): void {
    const target = this.stateToDelete();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.stateMasterService.deleteState(target.id).subscribe({
      next: (res: any) => {
        this.isDeleting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200) {
          this.stateToDelete.set(null);
          this.notification.success(body?.message || 'State deleted successfully');
          this.loadStates();
        } else {
          this.notification.error(res?.error?.message || body?.message || 'Could not delete state');
        }
      },
      error: (err: any) => {
        this.isDeleting.set(false);
        this.notification.error(err?.error?.message || 'Failed to delete state.');
      },
    });
  }

  getStateCode(item: StateRecord | null | undefined): string {
    return item?.state_code ?? item?.stateCode ?? item?.code ?? '';
  }

  normalizeTimestamp(value?: string): string {
    return value ? value.replace(' ', 'T') : '';
  }
}
