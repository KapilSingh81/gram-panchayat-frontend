import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { SearchableSelect } from '../../../shared/components/searchable-select/searchable-select';
import { NotificationService } from '../../../shared/services/notification-service/notificaiton';
import { resolveProfileImageUrl } from '../../../shared/services/auth-service/auth-service';
import { fileToBase64 } from '../../../shared/utils/file-base64.util';
import {
  VillagerFormPayload,
  VillagerGender,
  VillagerIdFormat,
  VillagerMasterService,
  VillagerRecord,
} from '../../../admin/master/villager-master/service/villager-master.service';
import { SpocAssignedVillage, SpocService } from '../../services/spoc.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;
const AADHAR_REGEX = /^[0-9]{12}$/;

@Component({
  selector: 'app-spoc-create-villager',
  imports: [CommonModule, SearchableSelect],
  templateUrl: './spoc-create-villager.html',
  styleUrl: './spoc-create-villager.scss',
})
export class SpocCreateVillager implements OnInit {
  private readonly villagerService = inject(VillagerMasterService);
  private readonly spocService = inject(SpocService);
  private readonly notification = inject(NotificationService);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Passed via ngx-bootstrap ModalOptions initialState
  editData?: VillagerRecord | string;
  assignedVillages?: SpocAssignedVillage[];
  initialVillageId?: string;
  @Output() mapdata = new EventEmitter<boolean>();
  @Output() villagerSaved = new EventEmitter<VillagerRecord | null>();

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
  protected readonly villagesDdl = signal<SpocAssignedVillage[]>([]);
  protected readonly isLoadingVillages = signal<boolean>(false);

  private originalMaskedAadhar = '';
  private originalMaskedPhone = '';
  private originalVillageId = '';

  // Villager fields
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
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isEditMode = computed(() => this.editingVillagerId() !== null);

  ngOnInit(): void {
    if (Array.isArray(this.assignedVillages) && this.assignedVillages.length > 0) {
      this.villagesDdl.set(this.assignedVillages);
    } else {
      this.loadAssignedVillages();
    }

    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;

    if (existingRecord) {
      this.editingVillagerId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    if (this.initialVillageId) {
      this.villageId.set(this.initialVillageId);
    } else if (this.villagesDdl().length === 1) {
      this.villageId.set(this.villagesDdl()[0].id);
    }
  }

  private loadAssignedVillages(): void {
    this.isLoadingVillages.set(true);
    this.spocService.getSpocVillages().subscribe({
      next: (res: any) => {
        this.isLoadingVillages.set(false);
        const list = res?.body?.data;
        const villages: SpocAssignedVillage[] = Array.isArray(list) ? list : [];
        this.villagesDdl.set(villages);

        if (!this.villageId() && !this.isEditMode() && villages.length === 1) {
          this.villageId.set(villages[0].id);
        }
      },
      error: () => {
        this.isLoadingVillages.set(false);
        this.villagesDdl.set([]);
      },
    });
  }

  private populateForm(record: VillagerRecord): void {
    const resolvedVillageId = record.villageId || record.village?.id || '';
    this.originalMaskedAadhar = record.aadharNumber ?? '';
    this.originalMaskedPhone = record.phoneNumber ?? '';
    this.originalVillageId = resolvedVillageId;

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

    const submitPayload = (body: Record<string, any>) => {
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
          if (photoB64) payload['photograph'] = photoB64;
          if (docB64) payload['documentFile'] = docB64;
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
    const isUnchangedMaskedAadhar =
      this.isEditMode() && Boolean(this.originalMaskedAadhar) && aadhar === this.originalMaskedAadhar;
    if (!isUnchangedMaskedAadhar && !AADHAR_REGEX.test(aadhar)) {
      return 'Aadhar number must be exactly 12 digits.';
    }

    const phone = this.phoneNumber().trim();
    const isUnchangedMaskedPhone =
      this.isEditMode() && Boolean(this.originalMaskedPhone) && phone === this.originalMaskedPhone;
    if (!isUnchangedMaskedPhone && !PHONE_REGEX.test(phone)) {
      return 'Phone number must be exactly 10 digits.';
    }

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

    if (!this.villageId()) return 'Please select an assigned village.';

    if (this.documentFile() && !this.documentType().trim()) {
      return 'Document type is required when uploading a document file.';
    }

    return null;
  }

  buildPayload(): Partial<VillagerFormPayload> & Record<string, any> {
    const payload: Partial<VillagerFormPayload> & Record<string, any> = {
      villagerIdFormat: this.villagerIdFormat(),
      firstName: this.firstName().trim(),
      lastName: this.lastName().trim(),
      fatherHusbandName: this.fatherHusbandName().trim(),
      gender: this.gender() as VillagerGender,
      category: this.category().trim(),
      aadharNumber: this.aadharNumber().trim(),
      phoneNumber: this.phoneNumber().trim(),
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

    if (this.isEditMode() && this.villageId() !== this.originalVillageId) {
      // Clear parent location fields so backend resolveLocation re-derives them from the new village
      payload.gramPanchayatId = '';
      payload.blockId = '';
      payload.subDistrictId = '';
      payload.districtId = '';
      payload.stateId = '';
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
    if (body?.success || res?.status === 200 || res?.status === 201) {
      this.notification.success(body?.message || successMsg);
      this.mapdata.emit(true);
      this.villagerSaved.emit((body?.data as VillagerRecord) ?? null);
      this.closeModal();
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

  closeModal(): void {
    this.bsModalRef?.hide();
  }
}
