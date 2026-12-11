import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import {
  FAMILY_RELATION_OPTIONS,
  VillagerFamilyMember,
  VillagerFamilyMemberPayload,
  VillagerPortalService,
} from '../../../villager/services/villager-portal.service';
import {
  AuthService,
  getSessionUserDisplayName,
  getSessionUserInitials,
  resolveProfileImageUrl,
  SessionUser,
} from '../../services/auth-service/auth-service';
import { NotificationService } from '../../services/notification-service/notificaiton';
import { fileToBase64 } from '../../utils/file-base64.util';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9]{10}$/;

@Component({
  selector: 'app-user-profile',
  imports: [CommonModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  host: {
    '(document:keydown.escape)': 'onEscapeKey()',
  },
})
export class UserProfile implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly portalService = inject(VillagerPortalService);
  private readonly notification = inject(NotificationService);

  protected readonly relationOptions = FAMILY_RELATION_OPTIONS;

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

  // Villager Family Members state
  protected readonly familyMembers = signal<VillagerFamilyMember[]>([]);
  protected readonly isLoadingFamily = signal<boolean>(false);
  protected readonly familyFilter = signal<'ALL' | 'IN_VILLAGE' | 'OUT_OF_VILLAGE'>('ALL');
  protected readonly familySearch = signal<string>('');
  protected readonly isFamilyFormOpen = signal<boolean>(false);
  protected readonly editingMember = signal<VillagerFamilyMember | null>(null);
  protected readonly isSavingFamily = signal<boolean>(false);
  protected readonly familyFormError = signal<string | null>(null);

  protected readonly memberName = signal<string>('');
  protected readonly memberRelation = signal<string>('Father');
  protected readonly memberAge = signal<string>('');
  protected readonly memberGender = signal<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  protected readonly memberIsInVillage = signal<boolean>(true);
  protected readonly memberCurrentLocation = signal<string>('');
  protected readonly memberOccupation = signal<string>('');
  protected readonly memberEducation = signal<string>('');
  protected readonly memberPhone = signal<string>('');
  protected readonly memberNotes = signal<string>('');

  protected readonly familySummary = computed(() => {
    const list = this.familyMembers();
    const inVillage = list.filter((m) => m.isInVillage).length;
    return {
      total: list.length,
      inVillage,
      outOfVillage: list.length - inVillage,
    };
  });

  protected readonly filteredFamilyMembers = computed(() => {
    const filter = this.familyFilter();
    const q = this.familySearch().trim().toLowerCase();
    return this.familyMembers().filter((m) => {
      if (filter === 'IN_VILLAGE' && !m.isInVillage) return false;
      if (filter === 'OUT_OF_VILLAGE' && m.isInVillage) return false;
      if (!q) return true;
      return [m.name, m.relation, m.occupation, m.currentLocation, m.education]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  });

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
        if (this.isVillager()) {
          this.loadFamilyMembers();
        }
      },
      error: () => {
        this.isLoading.set(false);
        const fallback = this.authService.currentUser();
        if (fallback) this.populateForm(fallback);
        if (this.isVillager()) {
          this.loadFamilyMembers();
        }
      },
    });
  }

  // ---- Family Members CRUD (Villager) ----

  loadFamilyMembers(): void {
    this.isLoadingFamily.set(true);
    this.portalService.getFamilyMembers().subscribe({
      next: (res: any) => {
        this.isLoadingFamily.set(false);
        if (res?.body?.success) {
          this.familyMembers.set(res.body.data?.items || []);
        }
      },
      error: () => {
        this.isLoadingFamily.set(false);
      },
    });
  }

  openAddFamilyMember(): void {
    this.editingMember.set(null);
    this.familyFormError.set(null);
    this.memberName.set('');
    this.memberRelation.set('Father');
    this.memberAge.set('');
    this.memberGender.set('MALE');
    this.memberIsInVillage.set(true);
    this.memberCurrentLocation.set('');
    this.memberOccupation.set('');
    this.memberEducation.set('');
    this.memberPhone.set('');
    this.memberNotes.set('');
    this.isFamilyFormOpen.set(true);
  }

  openEditFamilyMember(member: VillagerFamilyMember): void {
    this.editingMember.set(member);
    this.familyFormError.set(null);
    this.memberName.set(member.name || '');
    this.memberRelation.set(member.relation || 'Other');
    this.memberAge.set(member.age !== undefined && member.age !== null ? String(member.age) : '');
    this.memberGender.set(member.gender || 'MALE');
    this.memberIsInVillage.set(Boolean(member.isInVillage));
    this.memberCurrentLocation.set(member.currentLocation || '');
    this.memberOccupation.set(member.occupation || '');
    this.memberEducation.set(member.education || '');
    this.memberPhone.set(member.phoneNumber || '');
    this.memberNotes.set(member.notes || '');
    this.isFamilyFormOpen.set(true);
  }

  closeFamilyForm(): void {
    if (this.isSavingFamily()) return;
    this.isFamilyFormOpen.set(false);
    this.editingMember.set(null);
    this.familyFormError.set(null);
  }

  protected onEscapeKey(): void {
    if (this.isFamilyFormOpen()) {
      this.closeFamilyForm();
    }
  }

  saveFamilyMember(event?: Event): void {
    event?.preventDefault();
    this.familyFormError.set(null);

    const name = this.memberName().trim();
    const relation = this.memberRelation().trim();
    const ageNum = Number(this.memberAge());
    const phone = this.memberPhone().trim();

    if (!name) return this.familyFormError.set('Member name is required.');
    if (!relation) return this.familyFormError.set('Relation is required.');
    if (this.memberAge().trim() === '' || !Number.isInteger(ageNum) || ageNum < 0 || ageNum > 130) {
      return this.familyFormError.set('Age must be a whole number between 0 and 130.');
    }
    if (phone && !PHONE_REGEX.test(phone)) {
      return this.familyFormError.set('Phone number must be 10 digits.');
    }

    const payload: VillagerFamilyMemberPayload = {
      name,
      relation,
      age: ageNum,
      gender: this.memberGender(),
      isInVillage: this.memberIsInVillage(),
      currentLocation: this.memberIsInVillage() ? '' : this.memberCurrentLocation().trim(),
      occupation: this.memberOccupation().trim(),
      education: this.memberEducation().trim(),
      phoneNumber: phone,
      notes: this.memberNotes().trim(),
    };

    const editing = this.editingMember();
    this.isSavingFamily.set(true);
    const req$ = editing
      ? this.portalService.updateFamilyMember(editing.id, payload)
      : this.portalService.createFamilyMember(payload);

    req$.subscribe({
      next: (res: any) => {
        this.isSavingFamily.set(false);
        if (res?.body?.success) {
          this.notification.success(
            editing ? 'Family member updated successfully' : 'Family member added successfully',
          );
          this.isFamilyFormOpen.set(false);
          this.editingMember.set(null);
          this.loadFamilyMembers();
        } else {
          const msg = res?.error?.message || res?.body?.message || 'Unable to save family member';
          this.familyFormError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err) => {
        this.isSavingFamily.set(false);
        const msg = err?.error?.message || 'Unable to save family member';
        this.familyFormError.set(msg);
        this.notification.error(msg);
      },
    });
  }

  async deleteFamilyMember(member: VillagerFamilyMember): Promise<void> {
    const result = await Swal.fire({
      title: `Remove ${member.name}?`,
      text: `Remove ${member.name} (${member.relation}) from your family member list?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, remove',
    });
    if (!result.isConfirmed) return;

    this.portalService.deleteFamilyMember(member.id).subscribe({
      next: (res: any) => {
        if (res?.body?.success) {
          this.notification.success('Family member removed');
          this.loadFamilyMembers();
        } else {
          this.notification.error(res?.error?.message || 'Unable to remove family member');
        }
      },
      error: (err) => {
        this.notification.error(err?.error?.message || 'Unable to remove family member');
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

    const payload: Record<string, any> = {
      phoneNumber: phone,
      email: emailVal,
      username: this.username().trim(),
    };

    if (this.isVillager()) {
      payload['firstName'] = this.firstName().trim();
      payload['lastName'] = this.lastName().trim();
      payload['fatherHusbandName'] = this.fatherHusbandName().trim();
      payload['gender'] = this.gender();
      if (this.dateOfBirth().trim()) payload['dateOfBirth'] = this.dateOfBirth().trim();
      if (this.religion().trim()) payload['religion'] = this.religion().trim();
      if (this.category().trim()) payload['category'] = this.category().trim();
      if (this.caste().trim()) payload['caste'] = this.caste().trim();
      if (this.voterId().trim()) payload['voterId'] = this.voterId().trim();
      if (this.khasraNumber().trim()) payload['khasraNumber'] = this.khasraNumber().trim();
      payload['address'] = this.address().trim();
    } else {
      payload['fullName'] = this.fullName().trim();
      if (this.organization().trim() || this.isStakeholder()) {
        payload['organization'] = this.organization().trim();
      }
      if (this.designation().trim() || this.isStakeholder()) {
        payload['designation'] = this.designation().trim();
      }
      if (!this.isSpoc() && !this.isStakeholder()) {
        payload['address'] = this.address().trim();
      }
    }

    if (nextPwd) {
      if (this.currentPassword()) payload['currentPassword'] = this.currentPassword();
      payload['newPassword'] = nextPwd;
      payload['confirmPassword'] = confirmPwd;
    }

    this.isSubmitting.set(true);

    const submitProfile = (body: Record<string, any>) => {
      this.authService.updateMyProfile(body).subscribe({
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
    };

    if (this.photoPreviewUrl()) {
      payload['photograph'] = this.photoPreviewUrl();
      submitProfile(payload);
      return;
    }
    const photoFile = this.photoFile();
    if (photoFile) {
      void fileToBase64(photoFile)
        .then((b64) => {
          payload['photograph'] = b64;
          submitProfile(payload);
        })
        .catch(() => {
          this.isSubmitting.set(false);
          this.formError.set('Unable to read selected photograph');
        });
      return;
    }
    if (this.removePhotoFlag()) {
      payload['removePhotograph'] = true;
    }
    submitProfile(payload);
  }
}
