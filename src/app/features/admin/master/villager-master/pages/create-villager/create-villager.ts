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
  VillagerFormPayload,
  VillagerGender,
  VillagerIdFormat,
  VillagerMasterService,
  VillagerRecord,
} from '../../service/villager-master.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;
const AADHAR_REGEX = /^[0-9]{12}$/;

@Component({
  selector: 'app-create-villager',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './create-villager.html',
  styleUrl: './create-villager.scss',
})
export class CreateVillager implements OnInit {
  private readonly villagerService = inject(VillagerMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Passed via ngx-bootstrap ModalOptions initialState
  editData?: VillagerRecord | string;
  initialStateId?: string;
  initialDistrictId?: string;
  initialSubDistrictId?: string;
  initialBlockId?: string;
  initialGramPanchayatId?: string;
  initialVillageId?: string;
  stateOptions?: StateDdlItem[];
  districtOptions?: DistrictDdlItem[];
  subDistrictOptions?: SubDistrictDdlItem[];
  blockOptions?: BlockDdlItem[];
  gramPanchayatOptions?: GramPanchayatDdlItem[];
  villageOptions?: VillageDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';
  protected readonly villagerIdFormatOptions = [
    { value: 'AUTO', label: 'Auto Generate ID' },
    { value: 'MANUAL', label: 'Manual Villager Code' },
  ];
  protected readonly genderOptions = [
    { value: 'MALE', label: 'Male' },
    { value: 'FEMALE', label: 'Female' },
    { value: 'OTHER', label: 'Other' },
  ];
  protected readonly categoryOptions = ['General', 'OBC', 'SC', 'ST', 'EWS'];
  protected readonly documentTypeOptions = [
    'Aadhar Card',
    'Voter ID',
    'Ration Card',
    'PAN Card',
    'Domicile Certificate',
    'Other',
  ];

  protected readonly editingVillagerId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly blocksDdl = signal<BlockDdlItem[]>([]);
  protected readonly gramPanchayatsDdl = signal<GramPanchayatDdlItem[]>([]);
  protected readonly villagesDdl = signal<VillageDdlItem[]>([]);

  // Strict Villager fields only
  protected readonly villagerIdFormat = signal<VillagerIdFormat>('AUTO');
  protected readonly villagerCode = signal<string>('');
  protected readonly firstName = signal<string>('');
  protected readonly lastName = signal<string>('');
  protected readonly fatherHusbandName = signal<string>('');
  protected readonly gender = signal<VillagerGender | ''>('');
  protected readonly dateOfBirth = signal<string>('');
  protected readonly age = signal<string>('');
  protected readonly religion = signal<string>('');
  protected readonly category = signal<string>('');
  protected readonly caste = signal<string>('');
  protected readonly aadharNumber = signal<string>('');
  protected readonly voterId = signal<string>('');
  protected readonly phoneNumber = signal<string>('');
  protected readonly email = signal<string>('');
  protected readonly address = signal<string>('');
  protected readonly khasraNumber = signal<string>('');

  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
  protected readonly subDistrictId = signal<string>('');
  protected readonly blockId = signal<string>('');
  protected readonly gramPanchayatId = signal<string>('');
  protected readonly villageId = signal<string>('');

  protected readonly password = signal<string>('');
  protected readonly showPassword = signal<boolean>(false);
  protected readonly documentType = signal<string>('');
  protected readonly photographFile = signal<File | null>(null);
  protected readonly documentFile = signal<File | null>(null);
  protected readonly documentBase64 = signal<string>('');
  protected readonly existingPhotograph = signal<string | null>(null);
  protected readonly existingDocumentFile = signal<string | null>(null);
  protected readonly photoPreviewUrl = signal<string>('');
  protected readonly displayPhotoUrl = computed(
    () => this.photoPreviewUrl() || resolveProfileImageUrl(this.existingPhotograph()),
  );
  protected readonly status = signal<boolean>(true);

  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingSubDistricts = signal<boolean>(false);
  protected readonly isLoadingBlocks = signal<boolean>(false);
  protected readonly isLoadingGramPanchayats = signal<boolean>(false);
  protected readonly isLoadingVillages = signal<boolean>(false);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingVillagerId() !== null);

  ngOnInit(): void {
    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;

    if (this.stateOptions && this.stateOptions.length > 0) {
      this.statesDdl.set(this.stateOptions);
    } else {
      this.loadStatesDropdown();
    }

    if (existingRecord) {
      this.editingVillagerId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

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
    if (this.villageOptions && this.villageOptions.length > 0) {
      this.villagesDdl.set(this.villageOptions);
    } else if (this.initialBlockId || this.initialGramPanchayatId) {
      this.loadVillagesDropdown({
        blockId: this.initialBlockId || undefined,
        gramPanchayatId: this.initialGramPanchayatId || undefined,
      });
    }
    if (this.initialVillageId) {
      this.villageId.set(this.initialVillageId);
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.editingVillagerId.set(id);
    const navRecord = history.state?.villagerRecord as VillagerRecord | undefined;
    if (navRecord && navRecord.id === id) {
      this.populateForm(navRecord);
      return;
    }

    this.fetchVillagerForEdit(id);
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

  private fetchVillagerForEdit(id: string): void {
    this.isLoadingRecord.set(true);
    this.villagerService.getVillagerById(id).subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const body = res?.body;
        if (body?.success && body?.data) {
          this.populateForm(body.data as VillagerRecord);
        } else {
          this.formError.set(body?.message || 'Unable to load villager details.');
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.formError.set('Unable to load villager details.');
      },
    });
  }

  private populateForm(record: VillagerRecord): void {
    const resolvedStateId = record.stateId || record.state?.id || '';
    const resolvedDistrictId = record.districtId || record.district?.id || '';
    const resolvedSubDistrictId = record.subDistrictId || record.subDistrict?.id || '';
    const resolvedBlockId = record.blockId || record.block?.id || '';
    const resolvedGpId = record.gramPanchayatId || record.gramPanchayat?.id || '';
    const resolvedVillageId = record.villageId || record.village?.id || '';

    this.villagerIdFormat.set(record.villagerCode ? 'MANUAL' : 'AUTO');
    this.villagerCode.set(record.villagerCode ?? '');
    this.firstName.set(record.firstName ?? '');
    this.lastName.set(record.lastName ?? '');
    this.fatherHusbandName.set(record.fatherHusbandName ?? '');
    this.gender.set(record.gender ?? '');
    this.dateOfBirth.set(record.dateOfBirth ? String(record.dateOfBirth).slice(0, 10) : '');
    this.age.set(record.age !== null && record.age !== undefined ? String(record.age) : '');
    this.religion.set(record.religion ?? '');
    this.category.set(record.category ?? '');
    this.caste.set(record.caste ?? '');
    this.aadharNumber.set(record.aadharNumber ?? '');
    this.voterId.set(record.voterId ?? '');
    this.phoneNumber.set(record.phoneNumber ?? '');
    this.email.set(record.email ?? '');
    this.address.set(record.address ?? '');
    this.khasraNumber.set(record.khasraNumber ?? '');

    this.stateId.set(resolvedStateId);
    this.districtId.set(resolvedDistrictId);
    this.subDistrictId.set(resolvedSubDistrictId);
    this.blockId.set(resolvedBlockId);
    this.gramPanchayatId.set(resolvedGpId);
    this.villageId.set(resolvedVillageId);

    this.documentType.set(record.documentType ?? '');
    this.existingPhotograph.set(record.photograph ?? null);
    this.existingDocumentFile.set(record.documentFile ?? null);
    this.photographFile.set(null);
    this.photoPreviewUrl.set('');
    this.documentFile.set(null);
    this.documentBase64.set('');
    this.password.set('');
    this.status.set(record.status ?? true);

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

  onStateChange(value: string): void {
    this.stateId.set(value);
    this.districtId.set('');
    this.subDistrictId.set('');
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.villageId.set('');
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
    this.villageId.set('');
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
    this.villageId.set('');
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.formError.set(null);
    this.loadBlocksDropdown(value);
  }

  onBlockChange(value: string): void {
    this.blockId.set(value);
    this.gramPanchayatId.set('');
    this.villageId.set('');
    this.villagesDdl.set([]);
    this.formError.set(null);
    this.loadGramPanchayatsDropdown(value);
    this.loadVillagesDropdown({ blockId: value || undefined });
  }

  onGramPanchayatChange(value: string): void {
    this.gramPanchayatId.set(value);
    this.villageId.set('');
    this.formError.set(null);
    this.loadVillagesDropdown({
      blockId: this.blockId() || undefined,
      gramPanchayatId: value || undefined,
    });
  }

  onVillagerIdFormatChange(value: string): void {
    this.villagerIdFormat.set(value === 'MANUAL' ? 'MANUAL' : 'AUTO');
    this.formError.set(null);
  }

  onGenderChange(value: string): void {
    this.gender.set(
      value === 'MALE' || value === 'FEMALE' || value === 'OTHER' ? value : '',
    );
    this.formError.set(null);
  }

  onPhotographSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files.length > 0 ? input.files[0] : null;
    this.photographFile.set(file);
    this.formError.set(null);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => this.photoPreviewUrl.set(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else {
      this.photoPreviewUrl.set('');
    }
  }

  onDocumentFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files.length > 0 ? input.files[0] : null;
    this.documentFile.set(file);
    this.formError.set(null);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => this.documentBase64.set(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else {
      this.documentBase64.set('');
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    const validationError = this.validateForm();
    if (validationError) {
      this.formError.set(validationError);
      return;
    }

    const payload = this.buildPayload();
    this.isSubmitting.set(true);
    const id = this.editingVillagerId();

    const submitPayload = (body: VillagerFormPayload) => {
      if (id) {
        this.villagerService.updateVillager(id, body).subscribe({
          next: (res) => this.handleResponse(res, 'Villager updated successfully.'),
          error: (err) => this.handleError(err, 'Failed to update villager.'),
        });
      } else {
        this.villagerService.createVillager(body).subscribe({
          next: (res) => this.handleResponse(res, 'Villager registered successfully.'),
          error: (err) => this.handleError(err, 'Failed to register villager.'),
        });
      }
    };

    const needsPhotoRead = Boolean(this.photographFile() && !this.photoPreviewUrl());
    const needsDocRead = Boolean(this.documentFile() && !this.documentBase64());
    if (needsPhotoRead || needsDocRead) {
      void Promise.all([
        needsPhotoRead ? fileToBase64(this.photographFile()!) : Promise.resolve(this.photoPreviewUrl()),
        needsDocRead ? fileToBase64(this.documentFile()!) : Promise.resolve(this.documentBase64()),
      ])
        .then(([photoB64, docB64]) => {
          if (photoB64) payload.photograph = photoB64;
          if (docB64) payload.documentFile = docB64;
          submitPayload(payload);
        })
        .catch(() => {
          this.isSubmitting.set(false);
          this.formError.set('Failed to read selected file.');
        });
      return;
    }

    submitPayload(payload);
  }

  private validateForm(): string | null {
    if (this.villagerIdFormat() === 'MANUAL' && !this.villagerCode().trim()) {
      return 'Villager Code is required when Manual ID format is selected.';
    }
    if (!this.firstName().trim()) return 'First name is required.';
    if (!this.lastName().trim()) return 'Last name is required.';
    if (!this.fatherHusbandName().trim()) return 'Father / Husband name is required.';
    if (!this.gender()) return 'Please select gender.';
    if (!this.category().trim()) return 'Please select category.';

    const aadhar = this.aadharNumber().trim();
    if (!AADHAR_REGEX.test(aadhar)) return 'Aadhar number must be exactly 12 digits.';

    const phone = this.phoneNumber().trim();
    if (!PHONE_REGEX.test(phone)) return 'Phone number must be exactly 10 digits.';

    const mail = this.email().trim();
    if (mail && !EMAIL_REGEX.test(mail)) return 'Please enter a valid email address.';

    if (!this.dateOfBirth().trim() && this.age().trim()) {
      const parsedAge = Number(this.age());
      if (Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 130) {
        return 'Age must be between 0 and 130.';
      }
    }

    if (this.password() && this.password().length < 8) {
      return 'Password must be at least 8 characters when provided.';
    }

    if (!this.stateId()) return 'Please select a state.';
    if (!this.districtId()) return 'Please select a district.';
    if (!this.subDistrictId() && !this.blockId()) return 'Please select a sub-district.';
    if (!this.blockId() && !this.gramPanchayatId()) {
      return 'Please select a Block or Gram Panchayat.';
    }
    if (!this.villageId()) return 'Please select a village.';

    if (this.documentFile() && !this.documentType().trim()) {
      return 'Document type is required when uploading a document file.';
    }

    return null;
  }

  // Build strict Villager-only JSON payload with Base64 files
  buildPayload(): VillagerFormPayload {
    const payload: VillagerFormPayload = {
      villagerIdFormat: this.villagerIdFormat(),
      firstName: this.firstName().trim(),
      lastName: this.lastName().trim(),
      fatherHusbandName: this.fatherHusbandName().trim(),
      gender: this.gender() as VillagerGender,
      category: this.category().trim(),
      aadharNumber: this.aadharNumber().trim(),
      phoneNumber: this.phoneNumber().trim(),
      stateId: this.stateId(),
      districtId: this.districtId(),
      blockId: this.blockId(),
      villageId: this.villageId(),
      status: this.status(),
    };

    if (this.villagerIdFormat() === 'MANUAL' && this.villagerCode().trim()) {
      payload.villagerCode = this.villagerCode().trim();
    }

    if (this.dateOfBirth().trim()) {
      payload.dateOfBirth = this.dateOfBirth().trim();
    } else if (this.age().trim()) {
      payload.age = Number(this.age().trim());
    }

    if (this.religion().trim()) payload.religion = this.religion().trim();
    if (this.caste().trim()) payload.caste = this.caste().trim();
    if (this.voterId().trim()) payload.voterId = this.voterId().trim();
    if (this.email().trim()) payload.email = this.email().trim();
    if (this.address().trim()) payload.address = this.address().trim();
    if (this.khasraNumber().trim()) payload.khasraNumber = this.khasraNumber().trim();

    if (this.subDistrictId()) {
      payload.subDistrictId = this.subDistrictId();
    }
    if (this.gramPanchayatId()) {
      payload.gramPanchayatId = this.gramPanchayatId();
    }

    if (this.documentType().trim()) {
      payload.documentType = this.documentType().trim();
    }

    if (this.photoPreviewUrl()) {
      payload.photograph = this.photoPreviewUrl();
    }

    if (this.documentBase64()) {
      payload.documentFile = this.documentBase64();
    }

    if (this.password()) {
      payload.password = this.password();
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
    this.router.navigate(['/user/master/villager/list']);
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
