import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import {
  VillagerFamilyMember,
  VillagerPortalService,
} from '../../../villager/services/villager-portal.service';
import { AuthService } from '../../services/auth-service/auth-service';
import { NotificationService } from '../../services/notification-service/notificaiton';
import { UserProfile } from './profile';

describe('UserProfile', () => {
  let fixture: ComponentFixture<UserProfile>;
  let component: UserProfile;
  let mockFamilyMembers: VillagerFamilyMember[];
  let portalSpy: {
    getFamilyMembers: ReturnType<typeof vi.fn>;
    createFamilyMember: ReturnType<typeof vi.fn>;
    updateFamilyMember: ReturnType<typeof vi.fn>;
    deleteFamilyMember: ReturnType<typeof vi.fn>;
  };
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

    mockFamilyMembers = [
      {
        id: 'fm-1',
        villagerId: 'user-1',
        name: 'Mohan Kumar',
        relation: 'Father',
        age: 58,
        gender: 'MALE',
        isInVillage: true,
        occupation: 'Farmer',
      },
      {
        id: 'fm-2',
        villagerId: 'user-1',
        name: 'Amit Kumar',
        relation: 'Son',
        age: 23,
        gender: 'MALE',
        isInVillage: false,
        currentLocation: 'Dehradun - Software Job',
        occupation: 'Engineer',
      },
    ];

    portalSpy = {
      getFamilyMembers: vi.fn(() =>
        of({ body: { success: true, data: { items: mockFamilyMembers } } }),
      ),
      createFamilyMember: vi.fn((payload) => {
        const created: VillagerFamilyMember = {
          id: 'fm-3',
          villagerId: 'user-1',
          ...payload,
        };
        mockFamilyMembers = [created, ...mockFamilyMembers];
        return of({ body: { success: true, data: created } });
      }),
      updateFamilyMember: vi.fn((id, payload) =>
        of({ body: { success: true, data: { id, villagerId: 'user-1', ...payload } } }),
      ),
      deleteFamilyMember: vi.fn(() => of({ body: { success: true } })),
    };

    authSpy = {
      currentUser: signal(userObj),
      currentUserName: () => userObj.fullName,
      currentUserRole: () => roleName,
      getMyProfile: vi.fn(() => of({ body: { success: true, data: userObj } })),
      updateMyProfile: vi.fn((payload: Record<string, any>) =>
        of({
          body: {
            success: true,
            message: 'Profile updated successfully',
            data: {
              ...userObj,
              fullName:
                payload['fullName'] || `${payload['firstName']} ${payload['lastName']}`,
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
        { provide: VillagerPortalService, useValue: portalSpy },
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

  it('should allow Admin to update profile and profile image as Base64', async () => {
    await setupForRole('Admin', { organization: 'GP HQ', designation: 'Administrator' });
    (component as any).fullName.set('Updated Admin');
    const b64Photo = 'data:image/png;base64,iVBORw0KGgo=';
    (component as any).photoPreviewUrl.set(b64Photo);

    component.saveProfile(new Event('submit'));
    expect(authSpy.updateMyProfile).toHaveBeenCalled();
    const sentPayload = authSpy.updateMyProfile.mock.calls[0][0] as Record<string, any>;
    expect(sentPayload instanceof FormData).toBe(false);
    expect(sentPayload['fullName']).toBe('Updated Admin');
    expect(sentPayload['photograph']).toBe(b64Photo);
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
    const sentPayload = authSpy.updateMyProfile.mock.calls[0][0] as Record<string, any>;
    expect(sentPayload['firstName']).toBe('Ramesh');
    expect(sentPayload['lastName']).toBe('Sharma');
    expect(sentPayload['khasraNumber']).toBe('142/2');
  });

  it('should list, filter, and add Villager family members with In Village / Out of Village status', async () => {
    await setupForRole('Villager', {
      firstName: 'Ramesh',
      lastName: 'Kumar',
      fatherHusbandName: 'Mohan Kumar',
    });

    expect(portalSpy.getFamilyMembers).toHaveBeenCalled();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Mohan Kumar');
    expect(text).toContain('Amit Kumar');
    expect(text).toContain('In Village: 1');
    expect(text).toContain('Out of Village: 1');

    (component as any).familyFilter.set('OUT_OF_VILLAGE');
    fixture.detectChanges();
    expect((component as any).filteredFamilyMembers().length).toBe(1);
    expect((component as any).filteredFamilyMembers()[0].name).toBe('Amit Kumar');

    (component as any).familyFilter.set('ALL');
    component.openAddFamilyMember();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.fixed.inset-0.z-50')).toBeTruthy();
    (component as any).memberName.set('Sunita Devi');
    (component as any).memberRelation.set('Spouse');
    (component as any).memberAge.set('48');
    (component as any).memberIsInVillage.set(true);
    (component as any).memberOccupation.set('Homemaker');
    component.saveFamilyMember();
    fixture.detectChanges();

    expect(portalSpy.createFamilyMember).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Sunita Devi',
        relation: 'Spouse',
        age: 48,
        isInVillage: true,
        occupation: 'Homemaker',
      }),
    );
  });
});
