import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import {
  CommonService,
  StateDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import {
  DistrictMasterService,
  DistrictPayload,
  DistrictRecord,
} from '../../service/district-master.service';

@Component({
  selector: 'app-create-district',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './create-district.html',
  styleUrl: './create-district.scss',
})
export class CreateDistrict implements OnInit {
  private readonly districtService = inject(DistrictMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Provided via ngx-bootstrap initialState when opened in modal
  editData?: DistrictRecord | string;
  initialStateId?: string;
  stateOptions?: StateDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingDistrictId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly stateId = signal<string>('');
  protected readonly districtName = signal<string>('');
  protected readonly districtCode = signal<string>('');
  protected readonly status = signal<boolean>(true);
  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingDistrictId() !== null);

  ngOnInit(): void {
    if (this.stateOptions && this.stateOptions.length > 0) {
      this.statesDdl.set(this.stateOptions);
    } else {
      this.loadStatesDropdown();
    }

    if (this.initialStateId) {
      this.stateId.set(this.initialStateId);
    }

    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;
    if (existingRecord) {
      this.editingDistrictId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    const queryStateId = this.route.snapshot.queryParamMap.get('stateId');
    if (queryStateId) {
      this.stateId.set(queryStateId);
    }

    if (!id) return;

    this.editingDistrictId.set(id);
    const navRecord = history.state?.districtRecord as DistrictRecord | undefined;
    if (navRecord && navRecord.id === id) {
      this.populateForm(navRecord);
      return;
    }

    this.fetchDistrictForEdit(id);
  }

  private loadStatesDropdown(): void {
    this.commonService.getStateDropdown(this.defaultCountryId).subscribe({
      next: (res: any) => {
        const list = res?.body?.data;
        if (Array.isArray(list)) {
          this.statesDdl.set(list);
        }
      },
    });
  }

  private populateForm(record: DistrictRecord): void {
    this.stateId.set(record.stateId || this.initialStateId || '');
    this.districtName.set(record.name);
    this.districtCode.set(record.district_code ?? record.districtCode ?? record.code ?? '');
    this.status.set(record.status);
  }

  private fetchDistrictForEdit(id: string): void {
    this.isLoadingRecord.set(true);
    this.districtService.getDistrictList(this.stateId()).subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const list: DistrictRecord[] = res?.body?.data || [];
        const match = list.find((item) => item.id === id);
        if (match) {
          this.populateForm(match);
        } else {
          this.notification.error('District record not found');
          this.closeOrNavigateBack();
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.notification.error('Failed to load district details');
      },
    });
  }

  getStateOptionId(item: StateDdlItem): string {
    return item.id || item.value || '';
  }

  getStateOptionLabel(item: StateDdlItem): string {
    return item.stateName || item.name || item.label || '';
  }

  closeOrNavigateBack(): void {
    if (this.isSubmitting()) return;
    if (this.bsModalRef) {
      this.bsModalRef.hide();
    } else {
      this.router.navigateByUrl('/user/master/district/list');
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const selectedStateId = this.stateId().trim();
    const trimmedName = this.districtName().trim();
    const trimmedCode = this.districtCode().trim();

    if (!selectedStateId) {
      this.formError.set('Please select a state.');
      return;
    }
    if (!trimmedName) {
      this.formError.set('District name is required.');
      return;
    }

    this.formError.set(null);
    this.isSubmitting.set(true);

    const payload: DistrictPayload = {
      stateId: selectedStateId,
      name: trimmedName,
      ...(trimmedCode ? { district_code: trimmedCode } : {}),
      status: this.status(),
    };

    const editId = this.editingDistrictId();
    const request$ = editId
      ? this.districtService.updateDistrict(editId, payload)
      : this.districtService.createDistrict(payload);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200 || body?.code === 201) {
          this.notification.success(
            body?.message ||
              (editId ? 'District updated successfully' : 'District created successfully'),
          );
          if (this.bsModalRef) {
            this.mapdata.emit(true);
            this.bsModalRef.hide();
          } else {
            this.router.navigateByUrl('/user/master/district/list');
          }
        } else {
          const msg =
            res?.error?.message ||
            body?.message ||
            (editId ? 'Could not update district' : 'Could not create district');
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        const msg =
          err?.error?.message ||
          (editId ? 'Failed to update district.' : 'Failed to create district.');
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
  }
}
