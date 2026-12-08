import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth-service/auth-service';
import { NotificationService } from '../../services/notification-service/notificaiton';
import { UserProfile } from './profile';

describe('UserProfile', () => {
  let fixture: ComponentFixture<UserProfile>;
  let component: UserProfile;
  let authSpy: {
    currentUser: ReturnType<typeof signal<any>>;
    currentUserName: () => string;
    currentUserRole: () => string;
    getMyProfile: ReturnType<typeof vi.fn>;
    updateMyProfile: ReturnType<typeof vi.fn>;
    updateStoredUser: ReturnType<typeof vi.fn>;
  };

  const setupForRole = async (roleName: string, extraUser: Record<string, any> = {}) => {
    const userObj = {
      id: 'user-1',
      fullName: 'Test User',
      email: 'test@gp.in',
      username: 'test_user',
      phoneNumber: 'xxxxxxx210',
      role: { id: 'role-1', name: roleName },
      ...extraUser,
    };

    authSpy = {
      currentUser: signal(userObj),
      currentUserName: () => userObj.fullName,
      currentUserRole: () => roleName,
      getMyProfile: vi.fn(() => of({ body: { success: true, data: userObj } })),
      updateMyProfile: vi.fn((fd: FormData) =>
        of({
          body: {
            success: true,
            message: 'Profile updated successfully',
            data: {
              ...userObj,
              fullName: fd.get('fullName') || `${fd.get('firstName')} ${fd.get('lastName')}`,
              photograph: '/uploads/profiles/avatar.png',
            },
          },
        }),
      ),
      updateStoredUser: vi.fn(async () => {}),
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [UserProfile],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: AuthService, useValue: authSpy },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UserProfile);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  it('should allow Admin to update profile and profile image', async () => {
    await setupForRole('Admin', { organization: 'GP HQ', designation: 'Administrator' });
    (component as any).fullName.set('Updated Admin');
    const file = new File(['img'], 'avatar.png', { type: 'image/png' });
    (component as any).photoFile.set(file);

    component.saveProfile(new Event('submit'));
    expect(authSpy.updateMyProfile).toHaveBeenCalled();
    const sentFd = authSpy.updateMyProfile.mock.calls[0][0] as FormData;
    expect(sentFd.get('fullName')).toBe('Updated Admin');
    expect(sentFd.get('photograph')).toBe(file);
    expect(authSpy.updateStoredUser).toHaveBeenCalled();
  });

  it('should allow SPOC to update profile', async () => {
    await setupForRole('SPOC', { villages: [{ id: 'v-1', name: 'Rampur' }] });
    (component as any).fullName.set('Updated SPOC');
    component.saveProfile(new Event('submit'));
    expect(authSpy.updateMyProfile).toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Rampur');
  });

  it('should allow Villager to update profile including villager-specific fields', async () => {
    await setupForRole('Villager', {
      firstName: 'Ramesh',
      lastName: 'Kumar',
      fatherHusbandName: 'Suresh Kumar',
      gender: 'MALE',
      category: 'OBC',
      address: 'Ward 2',
      khasraNumber: '142/2',
    });

    (component as any).firstName.set('Ramesh');
    (component as any).lastName.set('Sharma');
    component.saveProfile(new Event('submit'));

    expect(authSpy.updateMyProfile).toHaveBeenCalled();
    const sentFd = authSpy.updateMyProfile.mock.calls[0][0] as FormData;
    expect(sentFd.get('firstName')).toBe('Ramesh');
    expect(sentFd.get('lastName')).toBe('Sharma');
    expect(sentFd.get('khasraNumber')).toBe('142/2');
  });
});
