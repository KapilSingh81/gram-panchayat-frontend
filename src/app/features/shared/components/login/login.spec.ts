import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { Router } from '@angular/router';

import { Login } from './login';
import { StorageService } from '../../services/storage-service/storage.service';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let router: Router;

  beforeEach(async () => {
    const storageStub = {
      getItem: async () => null,
      setItem: async () => {},
      removeItem: async () => {},
      clear: async () => {},
    };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideToastr(),
        { provide: StorageService, useValue: storageStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should route SPOC users to /user/spoc/dashboard and Admin users to /user/dashboard/home', () => {
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    component.redirectByRole({ role: { name: 'SPOC' } });
    expect(navSpy).toHaveBeenCalledWith('/user/spoc/dashboard');

    component.redirectByRole({ role: { name: 'Admin' } });
    expect(navSpy).toHaveBeenCalledWith('/user/dashboard/home');
  });
});
