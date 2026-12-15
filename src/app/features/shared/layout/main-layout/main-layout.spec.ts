import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { StorageService } from '../../services/storage-service/storage.service';

import { MainLayout } from './main-layout';

describe('MainLayout', () => {
  let component: MainLayout;
  let fixture: ComponentFixture<MainLayout>;

  beforeEach(async () => {
    const userSignal = signal<any>({
      fullName: 'Sky Admin',
      email: 'sky@gmail.com',
      username: 'SkyAdmin',
      role: { id: '1adb07ab-63d0-44d9-925e-b9c93db20129', name: 'Admin' },
    });

    await TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideToastr(),
        {
          provide: StorageService,
          useValue: {
            getItemSignal: () => userSignal,
            getItem: async () => userSignal(),
            setItem: async () => {},
            removeItem: async () => {},
            clear: async () => {},
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MainLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and display logged-in user details in sidebar', () => {
    expect(component).toBeTruthy();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Sky Admin');
    expect(text).toContain('Admin Portal');
    expect(text).toContain('SkyAdmin');
    expect(text).toContain('sky@gmail.com');
  });

  it('should switch sidebar menu to SPOC navigation when role is SPOC', async () => {
    const spocUserSignal = signal<any>({
      fullName: 'Ramesh Patel',
      email: 'ramesh@gp.in',
      username: 'ramesh_spoc',
      role: { id: 'role-spoc', name: 'SPOC' },
    });

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideToastr(),
        {
          provide: StorageService,
          useValue: {
            getItemSignal: () => spocUserSignal,
            getItem: async () => spocUserSignal(),
            setItem: async () => {},
            removeItem: async () => {},
            clear: async () => {},
          },
        },
      ],
    }).compileComponents();

    const spocFixture = TestBed.createComponent(MainLayout);
    spocFixture.detectChanges();
    await spocFixture.whenStable();

    const text = (spocFixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('SPOC Portal');
    expect(text).toContain('Service Issues');
    expect(text).toContain('Villagers');
    expect(text).not.toContain('State Master');
  });

  it('should switch sidebar menu to Villager navigation including Field Geofence when role is Villager', async () => {
    const villagerUserSignal = signal<any>({
      fullName: 'Kisan Farmer',
      username: 'VIL-001',
      role: { id: 'role-villager', name: 'Villager' },
    });

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideToastr(),
        {
          provide: StorageService,
          useValue: {
            getItemSignal: () => villagerUserSignal,
            getItem: async () => villagerUserSignal(),
            setItem: async () => {},
            removeItem: async () => {},
            clear: async () => {},
          },
        },
      ],
    }).compileComponents();

    const villagerFixture = TestBed.createComponent(MainLayout);
    villagerFixture.detectChanges();
    await villagerFixture.whenStable();

    const el = villagerFixture.nativeElement as HTMLElement;
    const text = el.textContent || '';
    expect(text).toContain('Villager Portal');
    expect(text).toContain('Dashboard');
    expect(text).toContain('My Crops & Stock');
    expect(text).toContain('Incoming Orders');
    expect(text).toContain('Field Geofence');
    expect(text).toContain('Service Issues');
    expect(text).toContain('E-Commerce Store');
    expect(el.querySelector('a[href="/user/villager/fields"]')).toBeTruthy();
    expect(el.querySelector('a[href="/user/villager/service-issue"]')).toBeTruthy();
  });
});
