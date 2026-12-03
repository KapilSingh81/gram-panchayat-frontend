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
});
