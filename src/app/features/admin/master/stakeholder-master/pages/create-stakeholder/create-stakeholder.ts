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
import { resolveProfileImageUrl } from '../../../../../shared/services/auth-service/auth-service';
import { fileToBase64 } from '../../../../../shared/utils/file-base64.util';
import {
  StakeholderCreatePayload,
  StakeholderMasterService,
  StakeholderRecord,
  StakeholderUpdatePayload,
} from '../../service/stakeholder-master.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;

@Component({
  selector: 'app-create-stakeholder',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './create-stakeholder.html',
  styleUrl: './create-stakeholder.scss',
})
export class CreateStakeholder implements OnInit {
  private readonly stakeholderService = inject(StakeholderMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Passed via ngx-bootstrap ModalOptions initialState
  editData?: StakeholderRecord | string;
  initialStateId?: string;
  initialDistrictId?: string;
  stateOptions?: StateDdlItem[];
  districtOptions?: DistrictDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingStakeholderId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);

  // Form fields (strictly Stakeholder schema only)
  protected readonly fullName = signal<string>('');
  protected readonly email = signal<string>('');
  protected readonly username = signal<string>('');
  protected readonly password = signal<string>('');
  protected readonly confirmPassword = signal<string>('');
  protected readonly showPassword = signal<boolean>(false);
  protected readonly phoneNumber = signal<string>('');
  protected readonly organization = signal<string>('');
  protected readonly designation = signal<string>('');
  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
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
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingStakeholderId() !== null);

  ngOnInit(): void {
    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;

    if (this.stateOptions && this.stateOptions.length > 0) {
      this.statesDdl.set(this.stateOptions);
    } else {
      this.loadStatesDropdown();
    }

    if (existingRecord) {
      this.editingStakeholderId.set(existingRecord.id);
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
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.editingStakeholderId.set(id);
    const navRecord = history.state?.stakeholderRecord as StakeholderRecord | undefined;
    if (navRecord && navRecord.id === id) {
      this.populateForm(navRecord);
      return;
    }

    this.fetchStakeholderForEdit(id);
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

  private fetchStakeholderForEdit(id: string): void {
    this.isLoadingRecord.set(true);
    this.stakeholderService.getStakeholderById(id).subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const body = res?.body;
        if (body?.success && body?.data) {
          this.populateForm(body.data as StakeholderRecord);
        } else {
          this.formError.set(body?.message || 'Unable to load stakeholder details.');
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.formError.set('Unable to load stakeholder details.');
      },
    });
  }

  private populateForm(record: StakeholderRecord): void {
    const resolvedStateId = record.stateId || record.state?.id || '';
    const resolvedDistrictId = record.districtId || record.district?.id || '';

    this.fullName.set(record.fullName ?? '');
    this.email.set(record.email ?? '');
    this.username.set(record.username ?? '');
    this.phoneNumber.set(record.phoneNumber ?? '');
    this.organization.set(record.organization ?? '');
    this.designation.set(record.designation ?? '');
    this.stateId.set(resolvedStateId);
    this.districtId.set(resolvedDistrictId);
    this.existingPhotograph.set(record.photograph ?? null);
    this.photographFile.set(null);
    this.photoPreviewUrl.set('');
    this.removePhotograph.set(false);
    this.status.set(record.status ?? true);
    this.password.set('');
    this.confirmPassword.set('');

    if (resolvedStateId) {
      this.loadDistrictsDropdown(resolvedStateId);
    }
  }

  onStateChange(value: string): void {
    this.stateId.set(value);
    this.districtId.set('');
    this.districtsDdl.set([]);
    this.formError.set(null);
    this.loadDistrictsDropdown(value);
  }

  onDistrictChange(value: string): void {
    this.districtId.set(value);
    this.formError.set(null);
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
    const id = this.editingStakeholderId();

    const sendPayload = (photoFields: { photograph?: string; removePhotograph?: boolean }) => {
      if (id) {
        const payload: StakeholderUpdatePayload = { ...this.buildUpdatePayload(), ...photoFields };
        this.stakeholderService.updateStakeholder(id, payload).subscribe({
          next: (res) => this.handleResponse(res, 'Stakeholder updated successfully.'),
          error: (err) => this.handleError(err, 'Failed to update stakeholder.'),
        });
      } else {
        const payload: StakeholderCreatePayload = { ...this.buildCreatePayload(), ...photoFields };
        this.stakeholderService.createStakeholder(payload).subscribe({
          next: (res) => this.handleResponse(res, 'Stakeholder created successfully.'),
          error: (err) => this.handleError(err, 'Failed to create stakeholder.'),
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
    const org = this.organization().trim();
    const desig = this.designation().trim();
    const pwd = this.password();
    const confirmPwd = this.confirmPassword();

    if (!name) return 'Full name is required.';
    if (!mail || !EMAIL_REGEX.test(mail)) return 'Valid email address is required.';
    if (!uname || uname.length < 3) return 'Username must be at least 3 characters.';
    if (!PHONE_REGEX.test(phone)) return 'Phone number must be exactly 10 digits.';
    if (!org) return 'Organization is required.';
    if (!desig) return 'Designation is required.';

    if (!this.isEditMode()) {
      if (!pwd || pwd.length < 8) return 'Password must be at least 8 characters.';
      if (pwd !== confirmPwd) return 'Password and confirm password do not match.';
    } else if (pwd || confirmPwd) {
      if (pwd.length < 8) return 'Password must be at least 8 characters.';
      if (pwd !== confirmPwd) return 'Password and confirm password do not match.';
    }

    return null;
  }

  // Build strict Stakeholder-only create payload
  buildCreatePayload(): StakeholderCreatePayload {
    return {
      fullName: this.fullName().trim(),
      email: this.email().trim(),
      username: this.username().trim(),
      password: this.password(),
      confirmPassword: this.confirmPassword(),
      phoneNumber: this.phoneNumber().trim(),
      organization: this.organization().trim(),
      designation: this.designation().trim(),
      stateId: this.stateId() || null,
      districtId: this.districtId() || null,
      status: this.status(),
    };
  }

  // Build strict Stakeholder-only update payload
  buildUpdatePayload(): StakeholderUpdatePayload {
    const payload: StakeholderUpdatePayload = {
      fullName: this.fullName().trim(),
      email: this.email().trim(),
      username: this.username().trim(),
      phoneNumber: this.phoneNumber().trim(),
      organization: this.organization().trim(),
      designation: this.designation().trim(),
      stateId: this.stateId() || null,
      districtId: this.districtId() || null,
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
    this.router.navigate(['/user/master/stakeholder/list']);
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
}
