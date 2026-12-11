import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import {
  BlockDdlItem,
  CommonService,
  DistrictDdlItem,
  GramPanchayatDdlItem,
  StateDdlItem,
  SubDistrictDdlItem,
  VillageDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import { resolveProfileImageUrl } from '../../../../../shared/services/auth-service/auth-service';
import { fileToBase64 } from '../../../../../shared/utils/file-base64.util';
import {
  SpocCreatePayload,
  SpocMasterService,
  SpocRecord,
  SpocType,
  SpocUpdatePayload,
} from '../../service/spoc-master.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;

@Component({
  selector: 'app-create-spoc',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './create-spoc.html',
  styleUrl: './create-spoc.scss',
})
export class CreateSpoc implements OnInit {
  private readonly spocService = inject(SpocMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Passed via ngx-bootstrap ModalOptions initialState
  editData?: SpocRecord | string;
  initialStateId?: string;
  initialDistrictId?: string;
  initialSubDistrictId?: string;
  initialBlockId?: string;
  initialGramPanchayatId?: string;
  stateOptions?: StateDdlItem[];
  districtOptions?: DistrictDdlItem[];
  subDistrictOptions?: SubDistrictDdlItem[];
  blockOptions?: BlockDdlItem[];
  gramPanchayatOptions?: GramPanchayatDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingSpocId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly blocksDdl = signal<BlockDdlItem[]>([]);
  protected readonly gramPanchayatsDdl = signal<GramPanchayatDdlItem[]>([]);
  protected readonly villagesDdl = signal<VillageDdlItem[]>([]);

  // Form fields (strictly SPOC schema only)
  protected readonly fullName = signal<string>('');
  protected readonly email = signal<string>('');
  protected readonly username = signal<string>('');
  protected readonly password = signal<string>('');
  protected readonly confirmPassword = signal<string>('');
  protected readonly showPassword = signal<boolean>(false);
  protected readonly phoneNumber = signal<string>('');
  protected readonly spocType = signal<SpocType>('SINGLE');
  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
  protected readonly subDistrictId = signal<string>('');
  protected readonly blockId = signal<string>('');
  protected readonly gramPanchayatId = signal<string>('');
  protected readonly villageIds = signal<string[]>([]);
  protected readonly status = signal<boolean>(true);
  protected readonly photographFile = signal<File | null>(null);
  protected readonly photoPreviewUrl = signal<string>('');
  protected readonly existingPhotograph = signal<string | null>(null);
  protected readonly removePhotograph = signal<boolean>(false);

  protected readonly displayPhotoUrl = computed(() => {
    if (this.photoPreviewUrl()) return this.photoPreviewUrl();
    if (this.removePhotograph()) return '';
    return resolveProfileImageUrl(this.existingPhotograph());
  });

  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingSubDistricts = signal<boolean>(false);
  protected readonly isLoadingBlocks = signal<boolean>(false);
  protected readonly isLoadingGramPanchayats = signal<boolean>(false);
  protected readonly isLoadingVillages = signal<boolean>(false);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingSpocId() !== null);
  protected readonly villageSearchQuery = signal<string>('');
  protected readonly filteredVillagesDdl = computed(() => {
    const term = this.villageSearchQuery().trim().toLowerCase();
    const list = this.villagesDdl();
    if (!term) return list;
    return list.filter((v) => this.getVillageLabel(v).toLowerCase().includes(term));
  });

  ngOnInit(): void {
    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;

    if (this.stateOptions && this.stateOptions.length > 0) {
      this.statesDdl.set(this.stateOptions);
    } else {
      this.loadStatesDropdown();
    }

    if (existingRecord) {
      this.editingSpocId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    // Create mode: apply any filter pre-selections only when explicitly passed from list
    if (this.initialStateId) {
      this.stateId.set(this.initialStateId);
      if (this.districtOptions && this.districtOptions.length > 0) {
        this.districtsDdl.set(this.districtOptions);
      } else {
        this.loadDistrictsDropdown(this.initialStateId);
      }
    }
    if (this.initialDistrictId) {
      this.districtId.set(this.initialDistrictId);
      if (this.subDistrictOptions && this.subDistrictOptions.length > 0) {
        this.subDistrictsDdl.set(this.subDistrictOptions);
      } else {
        this.loadSubDistrictsDropdown(this.initialDistrictId);
      }
    }
    if (this.initialSubDistrictId) {
      this.subDistrictId.set(this.initialSubDistrictId);
      if (this.blockOptions && this.blockOptions.length > 0) {
        this.blocksDdl.set(this.blockOptions);
      } else {
        this.loadBlocksDropdown(this.initialSubDistrictId);
      }
    }
    if (this.initialBlockId) {
      this.blockId.set(this.initialBlockId);
      if (this.blockOptions && this.blockOptions.length > 0 && this.blocksDdl().length === 0) {
        this.blocksDdl.set(this.blockOptions);
      }
      if (this.gramPanchayatOptions && this.gramPanchayatOptions.length > 0) {
        this.gramPanchayatsDdl.set(this.gramPanchayatOptions);
      } else {
        this.loadGramPanchayatsDropdown(this.initialBlockId);
      }
    }
    if (this.initialGramPanchayatId) {
      this.gramPanchayatId.set(this.initialGramPanchayatId);
    }
    if (this.initialBlockId || this.initialGramPanchayatId) {
      this.loadVillagesDropdown({
        blockId: this.initialBlockId || undefined,
        gramPanchayatId: this.initialGramPanchayatId || undefined,
      });
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.editingSpocId.set(id);
    const navRecord = history.state?.spocRecord as SpocRecord | undefined;
    if (navRecord && navRecord.id === id) {
      this.populateForm(navRecord);
      return;
    }

    this.fetchSpocForEdit(id);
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
      return;
    }
    this.isLoadingBlocks.set(true);
    this.commonService.getBlockDropdown(subDistrictId).subscribe({
      next: (res: any) => {
        this.isLoadingBlocks.set(false);
        const list = res?.body?.data;
        this.blocksDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingBlocks.set(false);
        this.blocksDdl.set([]);
      },
    });
  }

  private loadGramPanchayatsDropdown(blockId: string): void {
    if (!blockId) {
      this.gramPanchayatsDdl.set([]);
      return;
    }
    this.isLoadingGramPanchayats.set(true);
    this.commonService.getGramPanchayatDropdown(blockId).subscribe({
      next: (res: any) => {
        this.isLoadingGramPanchayats.set(false);
        const list = res?.body?.data;
        this.gramPanchayatsDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingGramPanchayats.set(false);
        this.gramPanchayatsDdl.set([]);
      },
    });
  }

  private loadVillagesDropdown(filters: { blockId?: string; gramPanchayatId?: string }): void {
    if (!filters.blockId && !filters.gramPanchayatId) {
      this.villagesDdl.set([]);
      return;
    }
    this.isLoadingVillages.set(true);
    this.commonService.getVillageDropdown(filters).subscribe({
      next: (res: any) => {
        this.isLoadingVillages.set(false);
        const list = res?.body?.data;
        this.villagesDdl.set(
          Array.isArray(list) ? list.filter((item: any) => !item.is_deleted) : [],
        );
      },
      error: () => {
        this.isLoadingVillages.set(false);
        this.villagesDdl.set([]);
      },
    });
  }

  private fetchSpocForEdit(id: string): void {
    this.isLoadingRecord.set(true);
    this.spocService.getSpocById(id).subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const body = res?.body;
        if (body?.success && body?.data) {
          this.populateForm(body.data as SpocRecord);
        } else {
          this.formError.set(body?.message || 'Unable to load SPOC details.');
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.formError.set('Unable to load SPOC details.');
      },
    });
  }

  private populateForm(record: SpocRecord): void {
    const resolvedStateId = record.stateId || record.state?.id || '';
    const resolvedDistrictId = record.districtId || record.district?.id || '';
    const resolvedSubDistrictId = record.subDistrictId || record.subDistrict?.id || '';
    const resolvedBlockId = record.blockId || record.block?.id || '';
    const resolvedGpId = record.gramPanchayatId || record.gramPanchayat?.id || '';
    const resolvedVillageIds =
      Array.isArray(record.villageIds) && record.villageIds.length > 0
        ? record.villageIds
        : Array.isArray(record.villages)
          ? record.villages.map((v) => v.id)
          : [];

    this.fullName.set(record.fullName ?? '');
    this.email.set(record.email ?? '');
    this.username.set(record.username ?? '');
    this.phoneNumber.set(record.phoneNumber ?? '');
    this.spocType.set(record.spocType === 'MULTIPLE' ? 'MULTIPLE' : 'SINGLE');
    this.stateId.set(resolvedStateId);
    this.districtId.set(resolvedDistrictId);
    this.subDistrictId.set(resolvedSubDistrictId);
    this.blockId.set(resolvedBlockId);
    this.gramPanchayatId.set(resolvedGpId);
    this.villageIds.set(resolvedVillageIds);
    this.existingPhotograph.set(record.photograph ?? null);
    this.photographFile.set(null);
    this.photoPreviewUrl.set('');
    this.removePhotograph.set(false);
    this.status.set(record.status ?? true);
    this.password.set('');
    this.confirmPassword.set('');

    if (resolvedStateId) this.loadDistrictsDropdown(resolvedStateId);
    if (resolvedDistrictId) this.loadSubDistrictsDropdown(resolvedDistrictId);
    if (resolvedSubDistrictId) this.loadBlocksDropdown(resolvedSubDistrictId);
    if (resolvedBlockId) this.loadGramPanchayatsDropdown(resolvedBlockId);
    if (resolvedBlockId || resolvedGpId) {
      this.loadVillagesDropdown({
        blockId: resolvedBlockId || undefined,
        gramPanchayatId: resolvedGpId || undefined,
      });
    }
  }

  onSpocTypeChange(type: SpocType): void {
    this.spocType.set(type);
    this.formError.set(null);
    if (type === 'SINGLE' && this.villageIds().length > 1) {
      this.villageIds.set([this.villageIds()[0]]);
    }
  }

  onStateChange(value: string): void {
    this.stateId.set(value);
    this.districtId.set('');
    this.subDistrictId.set('');
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.villageIds.set([]);
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.formError.set(null);
    this.loadDistrictsDropdown(value);
  }

  onDistrictChange(value: string): void {
    this.districtId.set(value);
    this.subDistrictId.set('');
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.villageIds.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.formError.set(null);
    this.loadSubDistrictsDropdown(value);
  }

  onSubDistrictChange(value: string): void {
    this.subDistrictId.set(value);
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.villageIds.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.formError.set(null);
    this.loadBlocksDropdown(value);
  }

  onBlockChange(value: string): void {
    this.blockId.set(value);
    this.gramPanchayatId.set('');
    this.villageIds.set([]);
    this.villageSearchQuery.set('');
    this.villagesDdl.set([]);
    this.formError.set(null);
    this.loadGramPanchayatsDropdown(value);
    this.loadVillagesDropdown({ blockId: value || undefined });
  }

  onGramPanchayatChange(value: string): void {
    this.gramPanchayatId.set(value);
    this.villageIds.set([]);
    this.villageSearchQuery.set('');
    this.formError.set(null);
    this.loadVillagesDropdown({
      blockId: this.blockId() || undefined,
      gramPanchayatId: value || undefined,
    });
  }

  onSingleVillageChange(villageId: string): void {
    this.villageIds.set(villageId ? [villageId] : []);
    this.formError.set(null);
  }

  toggleMultiVillage(villageId: string, checked: boolean): void {
    const current = this.villageIds();
    if (checked) {
      if (!current.includes(villageId)) {
        this.villageIds.set([...current, villageId]);
      }
    } else {
      this.villageIds.set(current.filter((id) => id !== villageId));
    }
    this.formError.set(null);
  }

  isVillageSelected(villageId: string): boolean {
    return this.villageIds().includes(villageId);
  }

  onPhotographSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.photographFile.set(file);
    this.removePhotograph.set(false);
    const reader = new FileReader();
    reader.onload = () => this.photoPreviewUrl.set(String(reader.result || ''));
    reader.readAsDataURL(file);
    input.value = '';
  }

  clearPhotograph(): void {
    this.photographFile.set(null);
    this.photoPreviewUrl.set('');
    this.removePhotograph.set(true);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    const validationError = this.validateForm();
    if (validationError) {
      this.formError.set(validationError);
      return;
    }

    this.isSubmitting.set(true);
    const id = this.editingSpocId();

    const sendPayload = (photoFields: { photograph?: string; removePhotograph?: boolean }) => {
      if (id) {
        const payload: SpocUpdatePayload = { ...this.buildUpdatePayload(), ...photoFields };
        this.spocService.updateSpoc(id, payload).subscribe({
          next: (res) => this.handleResponse(res, 'SPOC updated successfully.'),
          error: (err) => this.handleError(err, 'Failed to update SPOC.'),
        });
      } else {
        const payload: SpocCreatePayload = { ...this.buildCreatePayload(), ...photoFields };
        this.spocService.createSpoc(payload).subscribe({
          next: (res) => this.handleResponse(res, 'SPOC created successfully.'),
          error: (err) => this.handleError(err, 'Failed to create SPOC.'),
        });
      }
    };

    if (this.photoPreviewUrl()) {
      sendPayload({ photograph: this.photoPreviewUrl() });
      return;
    }
    const photoFile = this.photographFile();
    if (photoFile) {
      void fileToBase64(photoFile)
        .then((b64) => sendPayload({ photograph: b64 }))
        .catch(() => {
          this.isSubmitting.set(false);
          this.formError.set('Failed to read selected photograph.');
        });
      return;
    }
    if (this.removePhotograph()) {
      sendPayload({ removePhotograph: true });
      return;
    }
    sendPayload({});
  }

  private validateForm(): string | null {
    const name = this.fullName().trim();
    const mail = this.email().trim();
    const uname = this.username().trim();
    const phone = this.phoneNumber().trim();
    const pwd = this.password();
    const confirmPwd = this.confirmPassword();

    if (!name) return 'Full name is required.';
    if (!mail || !EMAIL_REGEX.test(mail)) return 'Valid email address is required.';
    if (!uname || uname.length < 3) return 'Username must be at least 3 characters.';
    if (!PHONE_REGEX.test(phone)) return 'Phone number must be exactly 10 digits.';

    if (!this.isEditMode()) {
      if (!pwd || pwd.length < 8) return 'Password must be at least 8 characters.';
      if (pwd !== confirmPwd) return 'Password and confirm password do not match.';
    } else if (pwd || confirmPwd) {
      if (pwd.length < 8) return 'Password must be at least 8 characters.';
      if (pwd !== confirmPwd) return 'Password and confirm password do not match.';
    }

    if (!this.stateId()) return 'Please select a state.';
    if (!this.districtId()) return 'Please select a district.';
    if (!this.subDistrictId() && !this.blockId()) return 'Please select a sub-district.';
    if (!this.blockId() && !this.gramPanchayatId()) {
      return 'Please select a Block or Gram Panchayat.';
    }

    const selectedVillages = this.villageIds();
    if (this.spocType() === 'SINGLE' && selectedVillages.length !== 1) {
      return 'Single SPOC requires exactly one assigned village.';
    }
    if (this.spocType() === 'MULTIPLE' && selectedVillages.length < 1) {
      return 'Multiple SPOC requires at least one assigned village.';
    }

    return null;
  }

  // Build strict SPOC-only create payload
  buildCreatePayload(): SpocCreatePayload {
    return {
      fullName: this.fullName().trim(),
      email: this.email().trim(),
      username: this.username().trim(),
      password: this.password(),
      confirmPassword: this.confirmPassword(),
      phoneNumber: this.phoneNumber().trim(),
      spocType: this.spocType(),
      stateId: this.stateId(),
      districtId: this.districtId(),
      ...(this.subDistrictId() ? { subDistrictId: this.subDistrictId() } : {}),
      blockId: this.blockId(),
      ...(this.gramPanchayatId() ? { gramPanchayatId: this.gramPanchayatId() } : {}),
      villageIds: [...this.villageIds()],
      status: this.status(),
    };
  }

  // Build strict SPOC-only update payload
  buildUpdatePayload(): SpocUpdatePayload {
    const payload: SpocUpdatePayload = {
      fullName: this.fullName().trim(),
      email: this.email().trim(),
      username: this.username().trim(),
      phoneNumber: this.phoneNumber().trim(),
      spocType: this.spocType(),
      stateId: this.stateId(),
      districtId: this.districtId(),
      ...(this.subDistrictId() ? { subDistrictId: this.subDistrictId() } : {}),
      blockId: this.blockId(),
      ...(this.gramPanchayatId() ? { gramPanchayatId: this.gramPanchayatId() } : {}),
      villageIds: [...this.villageIds()],
      status: this.status(),
    };
    if (this.password()) {
      payload.password = this.password();
      payload.confirmPassword = this.confirmPassword();
    }
    return payload;
  }

  private handleResponse(res: any, successMsg: string): void {
    this.isSubmitting.set(false);
    const body = res?.body;
    if (body?.success) {
      this.notification.success(body?.message || successMsg);
      this.mapdata.emit(true);
      this.closeOrNavigateBack();
      return;
    }

    const msg = res?.error?.message || body?.message || 'Operation failed. Please try again.';
    this.formError.set(msg);
    this.notification.error(msg);
  }

  private handleError(err: any, fallbackMsg: string): void {
    this.isSubmitting.set(false);
    const msg = err?.error?.message || fallbackMsg;
    this.formError.set(msg);
    this.notification.error(msg);
  }

  closeOrNavigateBack(): void {
    if (this.bsModalRef) {
      this.bsModalRef.hide();
      return;
    }
    this.router.navigate(['/user/master/spoc/list']);
  }

  getOptionId(item: { id?: string; value?: string }): string {
    return item.id || item.value || '';
  }

  getStateLabel(item: StateDdlItem): string {
    return item.stateName || item.name || item.label || 'Unnamed State';
  }

  getDistrictLabel(item: DistrictDdlItem): string {
    return item.name || item.districtName || item.label || 'Unnamed District';
  }

  getBlockLabel(item: BlockDdlItem): string {
    return item.name || item.blockName || item.label || 'Unnamed Block';
  }

  getGpLabel(item: GramPanchayatDdlItem): string {
    return item.name || item.gramPanchayatName || item.label || 'Unnamed Gram Panchayat';
  }

  getVillageLabel(item: VillageDdlItem): string {
    return item.name || item.villageName || item.label || 'Unnamed Village';
  }
}
