import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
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
  GramPanchayatPayload,
  GramPanchayatRecord,
} from '../../service/gram-panchayat-master.service';

@Component({
  selector: 'app-create-gram-panchayat',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './create-gram-panchayat.html',
  styleUrl: './create-gram-panchayat.scss',
})
export class CreateGramPanchayat implements OnInit {
  private readonly gpService = inject(GramPanchayatMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Provided via ngx-bootstrap initialState when opened in modal
  editData?: GramPanchayatRecord | string;
  initialStateId?: string;
  initialDistrictId?: string;
  initialSubDistrictId?: string;
  initialBlockId?: string;
  stateOptions?: StateDdlItem[];
  districtOptions?: DistrictDdlItem[];
  subDistrictOptions?: SubDistrictDdlItem[];
  blockOptions?: BlockDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingGpId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly blocksDdl = signal<BlockDdlItem[]>([]);

  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
  protected readonly subDistrictId = signal<string>('');
  protected readonly blockId = signal<string>('');
  protected readonly gramPanchayatName = signal<string>('');
  protected readonly status = signal<boolean>(true);

  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingSubDistricts = signal<boolean>(false);
  protected readonly isLoadingBlocks = signal<boolean>(false);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingGpId() !== null);

  ngOnInit(): void {
    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;

    if (this.initialStateId) {
      this.stateId.set(this.initialStateId);
    }
    if (this.initialDistrictId) {
      this.districtId.set(this.initialDistrictId);
    } else if (existingRecord?.block?.subDistrict?.districtId || existingRecord?.block?.districtId) {
      this.districtId.set(
        existingRecord.block.subDistrict?.districtId || existingRecord.block.districtId || '',
      );
    }
    if (this.initialSubDistrictId) {
      this.subDistrictId.set(this.initialSubDistrictId);
    } else if (existingRecord?.block?.subDistrictId) {
      this.subDistrictId.set(existingRecord.block.subDistrictId);
    }
    if (this.initialBlockId) {
      this.blockId.set(this.initialBlockId);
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

    if (this.blockOptions && this.blockOptions.length > 0) {
      this.blocksDdl.set(this.blockOptions);
    } else if (this.subDistrictId()) {
      this.loadBlocksDropdown(this.subDistrictId());
    }

    if (existingRecord) {
      this.editingGpId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    const queryBlockId = this.route.snapshot.queryParamMap.get('blockId');
    if (queryBlockId) {
      this.blockId.set(queryBlockId);
    }

    if (!id) return;

    this.editingGpId.set(id);
    const navRecord = history.state?.gramPanchayatRecord as GramPanchayatRecord | undefined;
    if (navRecord && navRecord.id === id) {
      this.populateForm(navRecord);
      return;
    }

    this.fetchGramPanchayatForEdit(id);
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
      this.blocksDdl.set([]);
      this.blockId.set('');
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

  private loadSubDistrictsDropdown(districtId: string): void {
    if (!districtId) {
      this.subDistrictsDdl.set([]);
      this.subDistrictId.set('');
      this.blocksDdl.set([]);
      this.blockId.set('');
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

  private loadBlocksDropdown(subDistrictId: string): void {
    if (!subDistrictId) {
      this.blocksDdl.set([]);
      this.blockId.set('');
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
      },
      error: () => {
        this.isLoadingBlocks.set(false);
        this.blocksDdl.set([]);
      },
    });
  }

  onStateChange(newStateId: string): void {
    this.stateId.set(newStateId);
    this.districtId.set('');
    this.subDistrictId.set('');
    this.blockId.set('');
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.formError.set(null);
    this.loadDistrictsDropdown(newStateId);
  }

  onDistrictChange(newDistrictId: string): void {
    this.districtId.set(newDistrictId);
    this.subDistrictId.set('');
    this.blockId.set('');
    this.blocksDdl.set([]);
    this.formError.set(null);
    this.loadSubDistrictsDropdown(newDistrictId);
  }

  onSubDistrictChange(newSubDistrictId: string): void {
    this.subDistrictId.set(newSubDistrictId);
    this.blockId.set('');
    this.formError.set(null);
    this.loadBlocksDropdown(newSubDistrictId);
  }

  private populateForm(record: GramPanchayatRecord): void {
    const resolvedDistrictId =
      record.block?.subDistrict?.districtId || record.block?.districtId || this.initialDistrictId || '';
    if (resolvedDistrictId) {
      this.districtId.set(resolvedDistrictId);
      if (this.subDistrictsDdl().length === 0) {
        this.loadSubDistrictsDropdown(resolvedDistrictId);
      }
    }
    const resolvedSubDistrictId =
      record.block?.subDistrictId || this.initialSubDistrictId || '';
    if (resolvedSubDistrictId) {
      this.subDistrictId.set(resolvedSubDistrictId);
      if (this.blocksDdl().length === 0) {
        this.loadBlocksDropdown(resolvedSubDistrictId);
      }
    }
    this.blockId.set(record.blockId || this.initialBlockId || '');
    this.gramPanchayatName.set(record.name);
    this.status.set(record.status);
  }

  private fetchGramPanchayatForEdit(id: string): void {
    if (!this.blockId()) return;
    this.isLoadingRecord.set(true);
    this.gpService.getGramPanchayatList(this.blockId()).subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const list: GramPanchayatRecord[] = res?.body?.data || [];
        const match = list.find((item) => item.id === id);
        if (match) {
          this.populateForm(match);
        } else {
          this.notification.error('Gram Panchayat record not found');
          this.closeOrNavigateBack();
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.notification.error('Failed to load Gram Panchayat details');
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

  getBlockOptionId(item: BlockDdlItem): string {
    return item.id || item.value || '';
  }

  getBlockOptionLabel(item: BlockDdlItem): string {
    return item.name || item.blockName || item.label || '';
  }

  closeOrNavigateBack(): void {
    if (this.isSubmitting()) return;
    if (this.bsModalRef) {
      this.bsModalRef.hide();
    } else {
      this.router.navigateByUrl('/user/master/gram-panchayat/list');
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const selectedBlockId = this.blockId().trim();
    const trimmedName = this.gramPanchayatName().trim();

    if (!selectedBlockId) {
      this.formError.set('Please select a block.');
      return;
    }
    if (!trimmedName) {
      this.formError.set('Gram Panchayat name is required.');
      return;
    }

    this.formError.set(null);
    this.isSubmitting.set(true);

    const payload: GramPanchayatPayload = {
      blockId: selectedBlockId,
      name: trimmedName,
      status: this.status(),
    };

    const editId = this.editingGpId();
    const request$ = editId
      ? this.gpService.updateGramPanchayat(editId, payload)
      : this.gpService.createGramPanchayat(payload);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200 || body?.code === 201) {
          this.notification.success(
            body?.message ||
              (editId
                ? 'Gram Panchayat updated successfully'
                : 'Gram Panchayat created successfully'),
          );
          if (this.bsModalRef) {
            this.mapdata.emit(true);
            this.bsModalRef.hide();
          } else {
            this.router.navigateByUrl('/user/master/gram-panchayat/list');
          }
        } else {
          const msg =
            res?.error?.message ||
            body?.message ||
            (editId ? 'Could not update Gram Panchayat' : 'Could not create Gram Panchayat');
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        const msg =
          err?.error?.message ||
          (editId ? 'Failed to update Gram Panchayat.' : 'Failed to create Gram Panchayat.');
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
  }
}
