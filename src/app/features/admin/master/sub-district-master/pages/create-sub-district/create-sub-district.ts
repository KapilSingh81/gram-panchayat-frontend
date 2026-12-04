import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import {
  CommonService,
  DistrictDdlItem,
  StateDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import {
  SubDistrictMasterService,
  SubDistrictPayload,
  SubDistrictRecord,
} from '../../service/sub-district-master.service';

@Component({
  selector: 'app-create-sub-district',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './create-sub-district.html',
  styleUrl: './create-sub-district.scss',
})
export class CreateSubDistrict implements OnInit {
  private readonly subDistrictService = inject(SubDistrictMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Provided via ngx-bootstrap initialState when opened in modal
  editData?: SubDistrictRecord | string;
  initialStateId?: string;
  initialDistrictId?: string;
  stateOptions?: StateDdlItem[];
  districtOptions?: DistrictDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingSubDistrictId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
  protected readonly subDistrictName = signal<string>('');
  protected readonly subDistrictCode = signal<string>('');
  protected readonly status = signal<boolean>(true);
  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingSubDistrictId() !== null);

  ngOnInit(): void {
    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;

    if (this.initialStateId) {
      this.stateId.set(this.initialStateId);
    } else if (existingRecord?.district?.stateId) {
      this.stateId.set(existingRecord.district.stateId);
    }

    if (this.initialDistrictId) {
      this.districtId.set(this.initialDistrictId);
    }

    if (this.stateOptions && this.stateOptions.length > 0) {
      this.statesDdl.set(this.stateOptions);
    } else {
      this.loadStatesDropdown();
    }

    if (this.districtOptions && this.districtOptions.length > 0) {
      this.districtsDdl.set(this.districtOptions);
    } else if (this.stateId()) {
      this.loadDistrictsDropdown(this.stateId());
    }

    if (existingRecord) {
      this.editingSubDistrictId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    const queryDistrictId = this.route.snapshot.queryParamMap.get('districtId');
    if (queryDistrictId) {
      this.districtId.set(queryDistrictId);
    }

    if (!id) return;

    this.editingSubDistrictId.set(id);
    const navRecord = history.state?.subDistrictRecord as SubDistrictRecord | undefined;
    if (navRecord && navRecord.id === id) {
      this.populateForm(navRecord);
      return;
    }

    this.fetchSubDistrictForEdit(id);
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

  private loadDistrictsDropdown(stateId: string): void {
    if (!stateId) {
      this.districtsDdl.set([]);
      this.districtId.set('');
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

  onStateChange(newStateId: string): void {
    this.stateId.set(newStateId);
    this.districtId.set('');
    this.formError.set(null);
    this.loadDistrictsDropdown(newStateId);
  }

  private populateForm(record: SubDistrictRecord): void {
    if (record.district?.stateId) {
      this.stateId.set(record.district.stateId);
      if (this.districtsDdl().length === 0) {
        this.loadDistrictsDropdown(record.district.stateId);
      }
    }
    this.districtId.set(record.districtId || this.initialDistrictId || '');
    this.subDistrictName.set(record.name);
    this.subDistrictCode.set(
      record.sub_district_code ?? record.subDistrictCode ?? record.code ?? '',
    );
    this.status.set(record.status);
  }

  private fetchSubDistrictForEdit(id: string): void {
    if (!this.districtId()) return;
    this.isLoadingRecord.set(true);
    this.subDistrictService.getSubDistrictList(this.districtId()).subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const list: SubDistrictRecord[] = res?.body?.data || [];
        const match = list.find((item) => item.id === id);
        if (match) {
          this.populateForm(match);
        } else {
          this.notification.error('Sub-District record not found');
          this.closeOrNavigateBack();
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.notification.error('Failed to load sub-district details');
      },
    });
  }

  closeOrNavigateBack(): void {
    if (this.isSubmitting()) return;
    if (this.bsModalRef) {
      this.bsModalRef.hide();
    } else {
      this.router.navigateByUrl('/user/master/sub-district/list');
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const selectedDistrictId = this.districtId().trim();
    const trimmedName = this.subDistrictName().trim();
    const trimmedCode = this.subDistrictCode().trim();

    if (!selectedDistrictId) {
      this.formError.set('Please select a district.');
      return;
    }
    if (!trimmedName) {
      this.formError.set('Sub-District name is required.');
      return;
    }

    this.formError.set(null);
    this.isSubmitting.set(true);

    const payload: SubDistrictPayload = {
      districtId: selectedDistrictId,
      name: trimmedName,
      ...(trimmedCode ? { sub_district_code: trimmedCode } : {}),
      status: this.status(),
    };

    const editId = this.editingSubDistrictId();
    const request$ = editId
      ? this.subDistrictService.updateSubDistrict(editId, payload)
      : this.subDistrictService.createSubDistrict(payload);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200 || body?.code === 201) {
          this.notification.success(
            body?.message ||
              (editId
                ? 'Sub-District updated successfully'
                : 'Sub-District created successfully'),
          );
          if (this.bsModalRef) {
            this.mapdata.emit(true);
            this.bsModalRef.hide();
          } else {
            this.router.navigateByUrl('/user/master/sub-district/list');
          }
        } else {
          const msg =
            res?.error?.message ||
            body?.message ||
            (editId ? 'Could not update sub-district' : 'Could not create sub-district');
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        const msg =
          err?.error?.message ||
          (editId ? 'Failed to update sub-district.' : 'Failed to create sub-district.');
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
  }
}
