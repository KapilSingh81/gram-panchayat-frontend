import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StakeholderMasterService } from './stakeholder-master.service';

describe('StakeholderMasterService', () => {
  let service: StakeholderMasterService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StakeholderMasterService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch stakeholder list with role=stakeholder', () => {
    service.getStakeholderList({ stateId: 's-1', districtId: 'd-1' }).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url.endsWith('user/list') &&
        r.params.get('role') === 'stakeholder' &&
        r.params.get('stateId') === 's-1' &&
        r.params.get('districtId') === 'd-1',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [] });
  });

  it('should post strict stakeholder payload to user/stakeholder/create', () => {
    const payload = {
      fullName: 'Anita Joshi',
      email: 'anita@ngo.org',
      username: 'anita_stakeholder',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      phoneNumber: '9876543210',
      organization: 'Himalayan Rural Trust',
      designation: 'Program Director',
      stateId: 's-1',
      districtId: null,
      status: true,
    };

    service.createStakeholder(payload).subscribe();

    const req = httpMock.expectOne((r) => r.url.endsWith('user/stakeholder/create'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ success: true, data: { id: 'stk-1', ...payload } });
  });
});
