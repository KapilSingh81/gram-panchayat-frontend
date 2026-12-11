import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import Swal from 'sweetalert2';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import { resolveProfileImageUrl } from '../../../../../shared/services/auth-service/auth-service';
import { fileToBase64 } from '../../../../../shared/utils/file-base64.util';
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
import {
  AnyUserRecord,
  RoleOption,
  UserMasterService,
} from '../../service/user-master.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;
const AADHAR_REGEX = /^[0-9]{12}$/;

@Component({
  selector: 'app-user-list',
  imports: [CommonModule, SearchableSelect],
  templateUrl: './user-list.html',
  styleUrl: './user-list.scss',
})
export class UserList implements OnInit {
  private readonly userService = inject(UserMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';
  protected readonly resolveProfileImageUrl = resolveProfileImageUrl;

  protected readonly roles = signal<RoleOption[]>([]);
  protected readonly users = signal<AnyUserRecord[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly searchQuery = signal<string>('');
  protected readonly filterRoleId = signal<string>('');

  // Modal state
  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly editingUser = signal<AnyUserRecord | null>(null);
  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly formError = signal<string | null>(null);

  // Common form fields
  protected readonly selectedRoleId = signal<string>('');
  protected readonly fullName = signal<string>('');
  protected readonly firstName = signal<string>('');
  protected readonly lastName = signal<string>('');
  protected readonly fatherHusbandName = signal<string>('');
  protected readonly gender = signal<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  protected readonly category = signal<string>('General');
  protected readonly aadharNumber = signal<string>('');
  protected readonly khasraNumber = signal<string>('');
  protected readonly username = signal<string>('');
  protected readonly email = signal<string>('');
  protected readonly phoneNumber = signal<string>('');
  protected readonly password = signal<string>('');
  protected readonly confirmPassword = signal<string>('');
  protected readonly showPassword = signal<boolean>(false);
  protected readonly organization = signal<string>('');
  protected readonly designation = signal<string>('');
  protected readonly address = signal<string>('');
  protected readonly status = signal<boolean>(true);

  // SPOC fields
  protected readonly spocType = signal<'SINGLE' | 'MULTIPLE'>('SINGLE');
  protected readonly villageIds = signal<string[]>([]);

  // Location cascading dropdowns
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly blocksDdl = signal<BlockDdlItem[]>([]);
  protected readonly gramPanchayatsDdl = signal<GramPanchayatDdlItem[]>([]);
  protected readonly villagesDdl = signal<VillageDdlItem[]>([]);

  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
  protected readonly subDistrictId = signal<string>('');
  protected readonly blockId = signal<string>('');
  protected readonly gramPanchayatId = signal<string>('');
  protected readonly villageId = signal<string>('');

  // Profile image
  protected readonly photographFile = signal<File | null>(null);
  protected readonly photoPreviewUrl = signal<string>('');
  protected readonly existingPhotograph = signal<string | null>(null);
  protected readonly removePhotograph = signal<boolean>(false);

  private originalMaskedPhone = '';
  private originalMaskedAadhar = '';

  protected readonly selectedRoleName = computed(() => {
    const rid = this.selectedRoleId();
    return this.roles().find((r) => r.id === rid)?.name || '';
  });

  protected readonly selectedRoleKey = computed(() =>
    this.selectedRoleName().trim().toLowerCase(),
  );

  protected readonly displayPhotoUrl = computed(() => {
    if (this.photoPreviewUrl()) return this.photoPreviewUrl();
    if (this.removePhotograph()) return '';
    return resolveProfileImageUrl(this.existingPhotograph());
  });

  protected readonly filteredUsers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const roleFilter = this.filterRoleId();
    return this.users().filter((u) => {
      if (roleFilter && u.roleId !== roleFilter) return false;
      if (!q) return true;
      return [u.fullName, u.username, u.email, u.phoneNumber, u.role?.name, u.villagerCode]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  });

  ngOnInit(): void {
    this.loadRoles();
    this.loadUsers();
    this.loadStatesDropdown();
  }

  loadRoles(): void {
    this.userService.getRoles().subscribe({
      next: (res: any) => {
        const list = res?.body?.data;
        if (Array.isArray(list)) {
          this.roles.set(list.filter((r: RoleOption) => r.status !== false));
        }
      },
    });
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.userService.getUsers().subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        const list = res?.body?.data;
        if (res?.body?.success && Array.isArray(list)) {
          this.users.set(list.filter((u: AnyUserRecord) => !u.is_deleted));
        } else {
          this.notification.error(res?.error?.message || res?.body?.message || 'Failed to load users');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.notification.error(err?.error?.message || 'Failed to load users');
      },
    });
  }

  private loadStatesDropdown(): void {
    this.commonService.getStateDropdown(this.defaultCountryId).subscribe({
      next: (res: any) => {
        const list = res?.body?.data;
        if (Array.isArray(list)) this.statesDdl.set(list);
      },
    });
  }

  onStateChange(value: string): void {
    this.stateId.set(value);
    this.districtId.set('');
    this.subDistrictId.set('');
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.villageId.set('');
    this.villageIds.set([]);
    this.districtsDdl.set([]);
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    if (!value) return;
    this.commonService.getDistrictDropdown(value).subscribe({
      next: (res: any) => this.districtsDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
    });
  }

  onDistrictChange(value: string): void {
    this.districtId.set(value);
    this.subDistrictId.set('');
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.villageId.set('');
    this.villageIds.set([]);
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    if (!value) return;
    this.commonService.getSubDistrictDropdown(value).subscribe({
      next: (res: any) => this.subDistrictsDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
    });
  }

  onSubDistrictChange(value: string): void {
    this.subDistrictId.set(value);
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.villageId.set('');
    this.villageIds.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    if (!value) return;
    this.commonService.getBlockDropdown(value).subscribe({
      next: (res: any) => this.blocksDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
    });
  }

  onBlockChange(value: string): void {
    this.blockId.set(value);
    this.gramPanchayatId.set('');
    this.villageId.set('');
    this.villageIds.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    if (!value) return;
    this.commonService.getGramPanchayatDropdown(value).subscribe({
      next: (res: any) => this.gramPanchayatsDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
    });
    this.commonService.getVillageDropdown({ blockId: value }).subscribe({
      next: (res: any) => this.villagesDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
    });
  }

  onGramPanchayatChange(value: string): void {
    this.gramPanchayatId.set(value);
    this.villageId.set('');
    this.villageIds.set([]);
    this.commonService.getVillageDropdown({
      blockId: this.blockId() || undefined,
      gramPanchayatId: value || undefined,
    }).subscribe({
      next: (res: any) => this.villagesDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
    });
  }

  toggleSpocVillage(vid: string, checked: boolean): void {
    if (this.spocType() === 'SINGLE') {
      this.villageIds.set(checked ? [vid] : []);
      return;
    }
    const curr = this.villageIds();
    this.villageIds.set(checked ? [...new Set([...curr, vid])] : curr.filter((x) => x !== vid));
  }

  openCreateModal(): void {
    this.editingUser.set(null);
    this.resetForm();
    const defaultRole = this.roles()[0];
    if (defaultRole) this.selectedRoleId.set(defaultRole.id);
    this.isModalOpen.set(true);
  }

  openEditModal(user: AnyUserRecord): void {
    this.editingUser.set(user);
    this.resetForm();
    this.originalMaskedPhone = user.phoneNumber || '';
    this.originalMaskedAadhar = user.aadharNumber || '';

    this.selectedRoleId.set(user.roleId || user.role?.id || '');
    this.fullName.set(user.fullName || '');
    this.firstName.set(user.firstName || '');
    this.lastName.set(user.lastName || '');
    this.fatherHusbandName.set(user.fatherHusbandName || '');
    this.gender.set(user.gender || 'MALE');
    this.category.set(user.category || 'General');
    this.aadharNumber.set(user.aadharNumber || '');
    this.khasraNumber.set(user.khasraNumber || '');
    this.username.set(user.username || '');
    this.email.set(user.email || '');
    this.phoneNumber.set(user.phoneNumber || '');
    this.organization.set(user.organization || '');
    this.designation.set(user.designation || '');
    this.address.set(user.address || '');
    this.spocType.set(user.spocType === 'MULTIPLE' ? 'MULTIPLE' : 'SINGLE');
    this.villageIds.set(user.villageIds || []);
    this.existingPhotograph.set(user.photograph || null);
    this.status.set(user.status ?? true);

    if (user.stateId) {
      this.stateId.set(user.stateId);
      this.commonService.getDistrictDropdown(user.stateId).subscribe({
        next: (res: any) => this.districtsDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
      });
    }
    if (user.districtId) {
      this.districtId.set(user.districtId);
      this.commonService.getSubDistrictDropdown(user.districtId).subscribe({
        next: (res: any) => this.subDistrictsDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
      });
    }
    if (user.subDistrictId) {
      this.subDistrictId.set(user.subDistrictId);
      this.commonService.getBlockDropdown(user.subDistrictId).subscribe({
        next: (res: any) => this.blocksDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
      });
    }
    if (user.blockId) {
      this.blockId.set(user.blockId);
      this.commonService.getGramPanchayatDropdown(user.blockId).subscribe({
        next: (res: any) => this.gramPanchayatsDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
      });
      this.commonService.getVillageDropdown({
        blockId: user.blockId,
        gramPanchayatId: user.gramPanchayatId || undefined,
      }).subscribe({
        next: (res: any) => this.villagesDdl.set(Array.isArray(res?.body?.data) ? res.body.data : []),
      });
    }
    if (user.gramPanchayatId) this.gramPanchayatId.set(user.gramPanchayatId);
    if (user.villageId) this.villageId.set(user.villageId);

    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.isSubmitting()) return;
    this.isModalOpen.set(false);
  }

  private resetForm(): void {
    this.formError.set(null);
    this.originalMaskedPhone = '';
    this.originalMaskedAadhar = '';
    this.selectedRoleId.set('');
    this.fullName.set('');
    this.firstName.set('');
    this.lastName.set('');
    this.fatherHusbandName.set('');
    this.gender.set('MALE');
    this.category.set('General');
    this.aadharNumber.set('');
    this.khasraNumber.set('');
    this.username.set('');
    this.email.set('');
    this.phoneNumber.set('');
    this.password.set('');
    this.confirmPassword.set('');
    this.organization.set('');
    this.designation.set('');
    this.address.set('');
    this.spocType.set('SINGLE');
    this.villageIds.set([]);
    this.stateId.set('');
    this.districtId.set('');
    this.subDistrictId.set('');
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.villageId.set('');
    this.districtsDdl.set([]);
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.photographFile.set(null);
    this.photoPreviewUrl.set('');
    this.existingPhotograph.set(null);
    this.removePhotograph.set(false);
    this.status.set(true);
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

  saveUser(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    const roleId = this.selectedRoleId();
    const roleKey = this.selectedRoleKey();
    if (!roleId) {
      this.formError.set('Please select a role.');
      return;
    }

    const phone = this.phoneNumber().trim();
    const isUnchangedPhone =
      Boolean(this.editingUser()) && Boolean(this.originalMaskedPhone) && phone === this.originalMaskedPhone;
    if (!isUnchangedPhone && !PHONE_REGEX.test(phone)) {
      this.formError.set('Phone number must be 10 digits.');
      return;
    }

    const mail = this.email().trim();
    if (roleKey !== 'villager' && (!mail || !EMAIL_REGEX.test(mail))) {
      this.formError.set('Valid email address is required.');
      return;
    }
    if (mail && !EMAIL_REGEX.test(mail)) {
      this.formError.set('Please enter a valid email address.');
      return;
    }

    const pwd = this.password();
    const cpwd = this.confirmPassword();
    if (!this.editingUser() && roleKey !== 'villager') {
      if (!pwd || pwd.length < 8) {
        this.formError.set('Password must be at least 8 characters.');
        return;
      }
      if (pwd !== cpwd) {
        this.formError.set('Password and confirm password do not match.');
        return;
      }
    } else if (pwd || cpwd) {
      if (pwd.length < 8) {
        this.formError.set('Password must be at least 8 characters.');
        return;
      }
      if (roleKey !== 'villager' && pwd !== cpwd) {
        this.formError.set('Password and confirm password do not match.');
        return;
      }
    }

    if (roleKey === 'villager') {
      if (!this.firstName().trim() || !this.lastName().trim() || !this.fatherHusbandName().trim()) {
        this.formError.set('First name, last name, and father/husband name are required.');
        return;
      }
      const aadhar = this.aadharNumber().trim();
      const isUnchangedAadhar =
        Boolean(this.editingUser()) && Boolean(this.originalMaskedAadhar) && aadhar === this.originalMaskedAadhar;
      if (!isUnchangedAadhar && !AADHAR_REGEX.test(aadhar)) {
        this.formError.set('Aadhar number must be 12 digits.');
        return;
      }
      if (!this.stateId() || !this.districtId() || !this.subDistrictId() || !this.blockId() || !this.villageId()) {
        this.formError.set('State, District, Sub-District, Block, and Village are required for Villager.');
        return;
      }
    } else {
      if (!this.fullName().trim()) {
        this.formError.set('Full name is required.');
        return;
      }
      if ((roleKey === 'spoc' || roleKey === 'stakeholder') && !this.username().trim()) {
        this.formError.set('Username is required.');
        return;
      }
      if (roleKey === 'stakeholder' && (!this.organization().trim() || !this.designation().trim())) {
        this.formError.set('Organization and designation are required for Stakeholder.');
        return;
      }
      if (roleKey === 'spoc') {
        if (!this.blockId() && !this.gramPanchayatId()) {
          this.formError.set('Block or Gram Panchayat is required for SPOC.');
          return;
        }
        if (this.villageIds().length === 0) {
          this.formError.set('Select at least one village for SPOC.');
          return;
        }
      }
    }

    const payload: Record<string, any> = {
      roleId,
      phoneNumber: phone,
      status: this.status(),
    };
    if (mail) payload['email'] = mail;
    if (this.username().trim()) payload['username'] = this.username().trim();
    if (pwd) {
      payload['password'] = pwd;
      payload['confirmPassword'] = cpwd || pwd;
    }

    if (roleKey === 'villager') {
      payload['firstName'] = this.firstName().trim();
      payload['lastName'] = this.lastName().trim();
      payload['fatherHusbandName'] = this.fatherHusbandName().trim();
      payload['gender'] = this.gender();
      payload['category'] = this.category().trim() || 'General';
      payload['aadharNumber'] = this.aadharNumber().trim();
      if (this.khasraNumber().trim()) payload['khasraNumber'] = this.khasraNumber().trim();
      if (this.address().trim()) payload['address'] = this.address().trim();
      payload['stateId'] = this.stateId();
      payload['districtId'] = this.districtId();
      payload['subDistrictId'] = this.subDistrictId();
      payload['blockId'] = this.blockId();
      if (this.gramPanchayatId()) payload['gramPanchayatId'] = this.gramPanchayatId();
      payload['villageId'] = this.villageId();
    } else {
      payload['fullName'] = this.fullName().trim();
      if (this.organization().trim()) payload['organization'] = this.organization().trim();
      if (this.designation().trim()) payload['designation'] = this.designation().trim();
      if (this.address().trim()) payload['address'] = this.address().trim();
      if (this.stateId()) payload['stateId'] = this.stateId();
      if (this.districtId()) payload['districtId'] = this.districtId();
      if (this.subDistrictId()) payload['subDistrictId'] = this.subDistrictId();
      if (this.blockId()) payload['blockId'] = this.blockId();
      if (this.gramPanchayatId()) payload['gramPanchayatId'] = this.gramPanchayatId();
      if (roleKey === 'spoc') {
        payload['spocType'] = this.spocType();
        payload['villageIds'] = [...this.villageIds()];
      }
    }

    const editing = this.editingUser();
    this.isSubmitting.set(true);

    const submitPayload = (body: Record<string, any>) => {
      const req$ = editing
        ? this.userService.updateUser(editing.id, body)
        : this.userService.createUser(body);

      req$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        if (res?.body?.success) {
          this.notification.success(
            res.body.message || (editing ? 'User updated successfully' : 'User created successfully'),
          );
          this.isModalOpen.set(false);
          this.loadUsers();
        } else {
          const msg = res?.error?.message || res?.body?.message || 'Unable to save user';
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const msg = err?.error?.message || 'Unable to save user';
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
    };

    if (this.photoPreviewUrl()) {
      payload['photograph'] = this.photoPreviewUrl();
      submitPayload(payload);
      return;
    }
    const photoFile = this.photographFile();
    if (photoFile) {
      void fileToBase64(photoFile)
        .then((b64) => {
          payload['photograph'] = b64;
          submitPayload(payload);
        })
        .catch(() => {
          this.isSubmitting.set(false);
          this.formError.set('Unable to read selected photograph');
        });
      return;
    }
    if (this.removePhotograph()) {
      payload['removePhotograph'] = true;
    }
    submitPayload(payload);
  }

  async deleteUser(user: AnyUserRecord): Promise<void> {
    const result = await Swal.fire({
      title: `Delete ${user.fullName}?`,
      text: `This will deactivate the ${user.role?.name || 'user'} account.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, delete user',
    });
    if (!result.isConfirmed) return;

    this.userService.deleteUser(user.id).subscribe({
      next: (res: any) => {
        if (res?.body?.success) {
          this.notification.success(res.body.message || 'User deleted successfully');
          this.loadUsers();
        } else {
          this.notification.error(res?.error?.message || res?.body?.message || 'Unable to delete user');
        }
      },
      error: (err) => {
        this.notification.error(err?.error?.message || 'Unable to delete user');
      },
    });
  }
}
