import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AuthService,
  getSessionUserDisplayName,
  getSessionUserInitials,
  resolveProfileImageUrl,
  SessionUser,
} from '../../services/auth-service/auth-service';
import { NotificationService } from '../../services/notification-service/notificaiton';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;

@Component({
  selector: 'app-user-profile',
  imports: [CommonModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class UserProfile implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  protected readonly profile = signal<SessionUser | null>(null);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly formError = signal<string | null>(null);

  // Common fields
  protected readonly fullName = signal<string>('');
  protected readonly username = signal<string>('');
  protected readonly email = signal<string>('');
  protected readonly phoneNumber = signal<string>('');
  protected readonly organization = signal<string>('');
  protected readonly designation = signal<string>('');

  // Villager fields
  protected readonly firstName = signal<string>('');
  protected readonly lastName = signal<string>('');
  protected readonly fatherHusbandName = signal<string>('');
  protected readonly gender = signal<string>('MALE');
  protected readonly dateOfBirth = signal<string>('');
  protected readonly religion = signal<string>('');
  protected readonly category = signal<string>('');
  protected readonly caste = signal<string>('');
  protected readonly voterId = signal<string>('');
  protected readonly khasraNumber = signal<string>('');
  protected readonly address = signal<string>('');

  // Password change (optional)
  protected readonly currentPassword = signal<string>('');
  protected readonly newPassword = signal<string>('');
  protected readonly confirmPassword = signal<string>('');
  protected readonly showPasswords = signal<boolean>(false);

  // Profile image
  protected readonly photoFile = signal<File | null>(null);
  protected readonly photoPreviewUrl = signal<string>('');
  protected readonly existingPhotoPath = signal<string>('');
  protected readonly removePhotoFlag = signal<boolean>(false);

  private originalMaskedPhone = '';

  protected readonly roleName = computed(() => {
    const p = this.profile();
    const r = p?.role;
    if (typeof r === 'string') return r;
    if (r?.name) return r.name;
    return this.authService.currentUserRole();
  });

  protected readonly roleKey = computed(() => this.roleName().trim().toLowerCase());
  protected readonly isVillager = computed(() => this.roleKey() === 'villager');
  protected readonly isSpoc = computed(() => this.roleKey() === 'spoc');
  protected readonly isStakeholder = computed(() => this.roleKey() === 'stakeholder');

  protected readonly homePath = computed(() => {
    if (this.isSpoc()) return '/user/spoc/dashboard';
    if (this.isVillager()) return '/user/villager/dashboard';
    return '/user/dashboard/home';
  });

  protected readonly displayAvatarUrl = computed(() => {
    if (this.photoPreviewUrl()) return this.photoPreviewUrl();
    if (this.removePhotoFlag()) return '';
    return resolveProfileImageUrl(this.existingPhotoPath());
  });

  protected readonly initials = computed(() =>
    getSessionUserInitials(
      this.fullName() || getSessionUserDisplayName(this.profile()) || this.authService.currentUserName(),
    ),
  );

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.authService.getMyProfile().subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        if (res?.body?.success && res.body.data) {
          this.populateForm(res.body.data);
          void this.authService.updateStoredUser(res.body.data);
        } else {
          const fallback = this.authService.currentUser();
          if (fallback) this.populateForm(fallback);
        }
      },
      error: () => {
        this.isLoading.set(false);
        const fallback = this.authService.currentUser();
        if (fallback) this.populateForm(fallback);
      },
    });
  }

  private populateForm(user: SessionUser): void {
    this.profile.set(user);
    this.originalMaskedPhone = user.phoneNumber || '';

    this.fullName.set(user.fullName || '');
    this.username.set(user.username || '');
    this.email.set(user.email || '');
    this.phoneNumber.set(user.phoneNumber || '');
    this.organization.set(user.organization || '');
    this.designation.set(user.designation || '');

    this.firstName.set(user['firstName'] || '');
    this.lastName.set(user['lastName'] || '');
    this.fatherHusbandName.set(user['fatherHusbandName'] || '');
    this.gender.set(user['gender'] || 'MALE');
    this.dateOfBirth.set(user['dateOfBirth'] || '');
    this.religion.set(user['religion'] || '');
    this.category.set(user['category'] || '');
    this.caste.set(user['caste'] || '');
    this.voterId.set(user['voterId'] || '');
    this.khasraNumber.set(user['khasraNumber'] || '');
    this.address.set(user['address'] || '');

    this.existingPhotoPath.set(user['photograph'] || '');
    this.photoFile.set(null);
    this.photoPreviewUrl.set('');
    this.removePhotoFlag.set(false);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.photoFile.set(file);
    this.removePhotoFlag.set(false);

    const reader = new FileReader();
    reader.onload = () => {
      this.photoPreviewUrl.set(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  clearPhoto(): void {
    this.photoFile.set(null);
    this.photoPreviewUrl.set('');
    this.removePhotoFlag.set(true);
  }

  saveProfile(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    const phone = this.phoneNumber().trim();
    const isUnchangedMaskedPhone =
      Boolean(this.originalMaskedPhone) && phone === this.originalMaskedPhone;
    if (!isUnchangedMaskedPhone && !PHONE_REGEX.test(phone)) {
      this.formError.set('Phone number must be 10 digits.');
      return;
    }

    const emailVal = this.email().trim();
    if (!this.isVillager() && !emailVal) {
      this.formError.set('Email is required.');
      return;
    }
    if (emailVal && !EMAIL_REGEX.test(emailVal)) {
      this.formError.set('Please enter a valid email address.');
      return;
    }

    if ((this.isSpoc() || this.isStakeholder()) && !this.username().trim()) {
      this.formError.set('Username is required.');
      return;
    }

    if (this.isVillager()) {
      if (!this.firstName().trim() || !this.lastName().trim()) {
        this.formError.set('First name and last name are required.');
        return;
      }
      if (!this.fatherHusbandName().trim()) {
        this.formError.set('Father / Husband name is required.');
        return;
      }
    } else if (!this.fullName().trim()) {
      this.formError.set('Full name is required.');
      return;
    }

    if (this.isStakeholder()) {
      if (!this.organization().trim() || !this.designation().trim()) {
        this.formError.set('Organization and designation are required.');
        return;
      }
    }

    const nextPwd = this.newPassword();
    const confirmPwd = this.confirmPassword();
    if (nextPwd || confirmPwd) {
      if (nextPwd.length < 8) {
        this.formError.set('New password must be at least 8 characters.');
        return;
      }
      if (nextPwd !== confirmPwd) {
        this.formError.set('New password and confirm password do not match.');
        return;
      }
    }

    const fd = new FormData();
    fd.append('phoneNumber', phone);
    fd.append('email', emailVal);
    fd.append('username', this.username().trim());

    if (this.isVillager()) {
      fd.append('firstName', this.firstName().trim());
      fd.append('lastName', this.lastName().trim());
      fd.append('fatherHusbandName', this.fatherHusbandName().trim());
      fd.append('gender', this.gender());
      if (this.dateOfBirth().trim()) fd.append('dateOfBirth', this.dateOfBirth().trim());
      if (this.religion().trim()) fd.append('religion', this.religion().trim());
      if (this.category().trim()) fd.append('category', this.category().trim());
      if (this.caste().trim()) fd.append('caste', this.caste().trim());
      if (this.voterId().trim()) fd.append('voterId', this.voterId().trim());
      if (this.khasraNumber().trim()) fd.append('khasraNumber', this.khasraNumber().trim());
      fd.append('address', this.address().trim());
    } else {
      fd.append('fullName', this.fullName().trim());
      if (this.organization().trim() || this.isStakeholder()) {
        fd.append('organization', this.organization().trim());
      }
      if (this.designation().trim() || this.isStakeholder()) {
        fd.append('designation', this.designation().trim());
      }
      if (!this.isSpoc() && !this.isStakeholder()) {
        fd.append('address', this.address().trim());
      }
    }

    if (this.photoFile()) {
      fd.append('photograph', this.photoFile()!);
    } else if (this.removePhotoFlag()) {
      fd.append('removePhotograph', 'true');
    }

    if (nextPwd) {
      if (this.currentPassword()) fd.append('currentPassword', this.currentPassword());
      fd.append('newPassword', nextPwd);
      fd.append('confirmPassword', confirmPwd);
    }

    this.isSubmitting.set(true);
    this.authService.updateMyProfile(fd).subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        if (res?.body?.success && res.body.data) {
          this.populateForm(res.body.data);
          this.currentPassword.set('');
          this.newPassword.set('');
          this.confirmPassword.set('');
          void this.authService.updateStoredUser(res.body.data);
          this.notification.success(res.body.message || 'Profile updated successfully');
        } else {
          const msg = res?.error?.message || res?.body?.message || 'Unable to update profile';
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const msg = err?.error?.message || 'Unable to update profile';
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
  }
}
