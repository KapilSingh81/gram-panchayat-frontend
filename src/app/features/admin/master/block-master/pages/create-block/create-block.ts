import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import {
  CommonService,
  DistrictDdlItem,
  StateDdlItem,
  SubDistrictDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import {
  BlockMasterService,
  BlockPayload,
  BlockRecord,
} from '../../service/block-master.service';

@Component({
  selector: 'app-create-block',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './create-block.html',
  styleUrl: './create-block.scss',
})
export class CreateBlock implements OnInit {
  private readonly blockService = inject(BlockMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Provided via ngx-bootstrap initialState when opened in modal
  editData?: BlockRecord | string;
  initialStateId?: string;
  initialDistrictId?: string;
  initialSubDistrictId?: string;
  stateOptions?: StateDdlItem[];
  districtOptions?: DistrictDdlItem[];
  subDistrictOptions?: SubDistrictDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingBlockId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
  protected readonly subDistrictId = signal<string>('');
  protected readonly blockName = signal<string>('');
  protected readonly blockCode = signal<string>('');
  protected readonly status = signal<boolean>(true);
  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingSubDistricts = signal<boolean>(false);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingBlockId() !== null);

  ngOnInit(): void {
    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;

    if (this.initialStateId) {
      this.stateId.set(this.initialStateId);
    } else if (existingRecord?.subDistrict?.district?.stateId || existingRecord?.district?.stateId) {
      this.stateId.set(
        existingRecord.subDistrict?.district?.stateId || existingRecord.district?.stateId || '',
      );
    }

    if (this.initialDistrictId) {
      this.districtId.set(this.initialDistrictId);
    } else if (existingRecord?.subDistrict?.districtId || existingRecord?.districtId) {
      this.districtId.set(
        existingRecord.subDistrict?.districtId || existingRecord.districtId || '',
      );
    }

    if (this.initialSubDistrictId) {
      this.subDistrictId.set(this.initialSubDistrictId);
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

    if (this.subDistrictOptions && this.subDistrictOptions.length > 0) {
      this.subDistrictsDdl.set(this.subDistrictOptions);
    } else if (this.districtId()) {
      this.loadSubDistrictsDropdown(this.districtId());
    }

    if (existingRecord) {
      this.editingBlockId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    const querySubDistrictId = this.route.snapshot.queryParamMap.get('subDistrictId');
    if (querySubDistrictId) {
      this.subDistrictId.set(querySubDistrictId);
    }

    if (!id) return;

    this.editingBlockId.set(id);
    const navRecord = history.state?.blockRecord as BlockRecord | undefined;
    if (navRecord && navRecord.id === id) {
      this.populateForm(navRecord);
      return;
    }

    this.fetchBlockForEdit(id);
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
      this.subDistrictsDdl.set([]);
      this.subDistrictId.set('');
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

  private loadSubDistrictsDropdown(districtId: string): void {
    if (!districtId) {
      this.subDistrictsDdl.set([]);
      this.subDistrictId.set('');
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

  onStateChange(newStateId: string): void {
    this.stateId.set(newStateId);
    this.districtId.set('');
    this.subDistrictId.set('');
    this.subDistrictsDdl.set([]);
    this.formError.set(null);
    this.loadDistrictsDropdown(newStateId);
  }

  onDistrictChange(newDistrictId: string): void {
    this.districtId.set(newDistrictId);
    this.subDistrictId.set('');
    this.formError.set(null);
    this.loadSubDistrictsDropdown(newDistrictId);
  }

  private populateForm(record: BlockRecord): void {
    const resolvedStateId =
      record.subDistrict?.district?.stateId || record.district?.stateId || this.initialStateId || '';
    if (resolvedStateId) {
      this.stateId.set(resolvedStateId);
      if (this.districtsDdl().length === 0) {
        this.loadDistrictsDropdown(resolvedStateId);
      }
    }
    const resolvedDistrictId =
      record.subDistrict?.districtId || record.districtId || this.initialDistrictId || '';
    if (resolvedDistrictId) {
      this.districtId.set(resolvedDistrictId);
      if (this.subDistrictsDdl().length === 0) {
        this.loadSubDistrictsDropdown(resolvedDistrictId);
      }
    }
    this.subDistrictId.set(record.subDistrictId || this.initialSubDistrictId || '');
    this.blockName.set(record.name);
    this.blockCode.set(record.block_code ?? record.blockCode ?? record.code ?? '');
    this.status.set(record.status);
  }

  private fetchBlockForEdit(id: string): void {
    if (!this.subDistrictId()) return;
    this.isLoadingRecord.set(true);
    this.blockService.getBlockList(this.subDistrictId()).subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const list: BlockRecord[] = res?.body?.data || [];
        const match = list.find((item) => item.id === id);
        if (match) {
          this.populateForm(match);
        } else {
          this.notification.error('Block record not found');
          this.closeOrNavigateBack();
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.notification.error('Failed to load block details');
      },
    });
  }

  getStateOptionId(item: StateDdlItem): string {
    return item.id || item.value || '';
  }

  getStateOptionLabel(item: StateDdlItem): string {
    return item.stateName || item.name || item.label || '';
  }

  getDistrictOptionId(item: DistrictDdlItem): string {
    return item.id || item.value || '';
  }

  getDistrictOptionLabel(item: DistrictDdlItem): string {
    return item.name || item.districtName || item.label || '';
  }

  closeOrNavigateBack(): void {
    if (this.isSubmitting()) return;
    if (this.bsModalRef) {
      this.bsModalRef.hide();
    } else {
      this.router.navigateByUrl('/user/master/block/list');
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const selectedSubDistrictId = this.subDistrictId().trim();
    const trimmedName = this.blockName().trim();
    const trimmedCode = this.blockCode().trim();

    if (!selectedSubDistrictId) {
      this.formError.set('Please select a sub-district.');
      return;
    }
    if (!trimmedName) {
      this.formError.set('Block name is required.');
      return;
    }

    this.formError.set(null);
    this.isSubmitting.set(true);

    const payload: BlockPayload = {
      subDistrictId: selectedSubDistrictId,
      name: trimmedName,
      ...(trimmedCode ? { block_code: trimmedCode } : {}),
      status: this.status(),
    };

    const editId = this.editingBlockId();
    const request$ = editId
      ? this.blockService.updateBlock(editId, payload)
      : this.blockService.createBlock(payload);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200 || body?.code === 201) {
          this.notification.success(
            body?.message || (editId ? 'Block updated successfully' : 'Block created successfully'),
          );
          if (this.bsModalRef) {
            this.mapdata.emit(true);
            this.bsModalRef.hide();
          } else {
            this.router.navigateByUrl('/user/master/block/list');
          }
        } else {
          const msg =
            res?.error?.message ||
            body?.message ||
            (editId ? 'Could not update block' : 'Could not create block');
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        const msg =
          err?.error?.message || (editId ? 'Failed to update block.' : 'Failed to create block.');
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
  }
}
