import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DashboardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should call dashboard/overview with only non-empty filter params', () => {
    service
      .getOverview({
        stateId: 'state-1',
        districtId: '',
        blockId: null,
        includeMap: true,
      })
      .subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url.endsWith('dashboard/overview') &&
        r.params.get('stateId') === 'state-1' &&
        r.params.get('includeMap') === 'true' &&
        !r.params.has('districtId') &&
        !r.params.has('blockId'),
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: {} });
  });

  it('should call dashboard/map with level and location params', () => {
    service
      .getMap({
        level: 'block',
        districtId: 'dist-1',
        limit: 500,
      })
      .subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url.endsWith('dashboard/map') &&
        r.params.get('level') === 'block' &&
        r.params.get('districtId') === 'dist-1' &&
        r.params.get('limit') === '500',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: {} });
  });
});
