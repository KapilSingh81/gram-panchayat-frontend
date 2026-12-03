import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SpocMasterService } from './spoc-master.service';

describe('SpocMasterService', () => {
  let service: SpocMasterService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SpocMasterService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch SPOC list with role=spoc and optional filters', () => {
    service
      .getSpocList({ stateId: 's-1', spocType: 'MULTIPLE' })
      .subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url.endsWith('user/list') &&
        r.params.get('role') === 'spoc' &&
        r.params.get('stateId') === 's-1' &&
        r.params.get('spocType') === 'MULTIPLE',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [] });
  });

  it('should post SPOC create payload to user/spoc/create', () => {
    const payload = {
      fullName: 'Ramesh Negi',
      email: 'ramesh@gp.in',
      username: 'ramesh_spoc',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      phoneNumber: '9876543210',
      spocType: 'SINGLE' as const,
      stateId: 's-1',
      districtId: 'd-1',
      blockId: 'b-1',
      gramPanchayatId: 'gp-1',
      villageIds: ['v-1'],
      status: true,
    };

    service.createSpoc(payload).subscribe();

    const req = httpMock.expectOne((r) => r.url.endsWith('user/spoc/create'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ success: true, data: { id: 'spoc-1', ...payload } });
  });
});
