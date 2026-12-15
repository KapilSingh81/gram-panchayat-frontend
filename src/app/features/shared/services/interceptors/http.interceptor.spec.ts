import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BsModalService } from 'ngx-bootstrap/modal';
import { CookieService } from 'ngx-cookie-service';
import { StorageService } from '../storage-service/storage.service';
import { HttpInterceptorService } from './http.interceptor';

describe('HttpInterceptorService', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let routerSpy: { navigate: ReturnType<typeof vi.fn> };
  let cookieSpy: { get: ReturnType<typeof vi.fn>; delete: ReturnType<typeof vi.fn> };
  let storageSpy: { clear: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    routerSpy = { navigate: vi.fn().mockResolvedValue(true) };
    cookieSpy = { get: vi.fn(() => 'jwt-token'), delete: vi.fn() };
    storageSpy = { clear: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([HttpInterceptorService])),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy },
        { provide: CookieService, useValue: cookieSpy },
        { provide: StorageService, useValue: storageSpy },
        { provide: BsModalService, useValue: { getModalsCount: () => 0, hide: vi.fn() } },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should NOT clear session or redirect to /login on 403 Forbidden', () => {
    let capturedStatus = 0;
    http.get('/api/service-issue/list').subscribe({
      error: (err) => {
        capturedStatus = err.status;
      },
    });

    const req = httpMock.expectOne('/api/service-issue/list');
    req.flush({ message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

    expect(capturedStatus).toBe(403);
    expect(cookieSpy.delete).not.toHaveBeenCalled();
    expect(storageSpy.clear).not.toHaveBeenCalled();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should clear session and redirect to /login on 401 Unauthorized', () => {
    let capturedStatus = 0;
    http.get('/api/service-issue/list').subscribe({
      error: (err) => {
        capturedStatus = err.status;
      },
    });

    const req = httpMock.expectOne('/api/service-issue/list');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(capturedStatus).toBe(401);
    expect(cookieSpy.delete).toHaveBeenCalledWith('gram-connect-token', '/');
    expect(storageSpy.clear).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });
});
