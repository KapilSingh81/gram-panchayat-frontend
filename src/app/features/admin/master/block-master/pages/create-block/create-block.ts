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
  stateOptions?: StateDdlItem[];
  districtOptions?: DistrictDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingBlockId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
  protected readonly blockName = signal<string>('');
  protected readonly status = signal<boolean>(true);
  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingBlockId() !== null);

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
      this.editingBlockId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    const queryDistrictId = this.route.snapshot.queryParamMap.get('districtId');
    if (queryDistrictId) {
      this.districtId.set(queryDistrictId);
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

  private populateForm(record: BlockRecord): void {
    if (record.district?.stateId) {
      this.stateId.set(record.district.stateId);
      if (this.districtsDdl().length === 0) {
        this.loadDistrictsDropdown(record.district.stateId);
      }
    }
    this.districtId.set(record.districtId || this.initialDistrictId || '');
    this.blockName.set(record.name);
    this.status.set(record.status);
  }

  private fetchBlockForEdit(id: string): void {
    if (!this.districtId()) return;
    this.isLoadingRecord.set(true);
    this.blockService.getBlockList(this.districtId()).subscribe({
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
    const selectedDistrictId = this.districtId().trim();
    const trimmedName = this.blockName().trim();

    if (!selectedDistrictId) {
      this.formError.set('Please select a district.');
      return;
    }
    if (!trimmedName) {
      this.formError.set('Block name is required.');
      return;
    }

    this.formError.set(null);
    this.isSubmitting.set(true);

    const payload: BlockPayload = {
      districtId: selectedDistrictId,
      name: trimmedName,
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
