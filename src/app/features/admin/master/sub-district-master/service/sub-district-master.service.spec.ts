import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { SubDistrictMasterService } from './sub-district-master.service';

describe('SubDistrictMasterService', () => {
  let service: SubDistrictMasterService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SubDistrictMasterService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should call sub-district/list with districtId', () => {
    service.getSubDistrictList('dist-1').subscribe();
    const req = httpMock.expectOne(
      (r) => r.url.endsWith('sub-district/list') && r.params.get('districtId') === 'dist-1',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [] });
  });

  it('should call sub-district/create and sub-district/update with sub_district_code', () => {
    service
      .createSubDistrict({
        districtId: 'dist-1',
        name: 'Addateegala',
        sub_district_code: '4887',
        status: true,
      })
      .subscribe();
    const createReq = httpMock.expectOne((r) => r.url.endsWith('sub-district/create'));
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body.sub_district_code).toBe('4887');
    createReq.flush({ success: true, data: {} });

    service
      .updateSubDistrict('sd-1', {
        districtId: 'dist-1',
        name: 'Addateegala',
        sub_district_code: '4887',
        status: true,
      })
      .subscribe();
    const updateReq = httpMock.expectOne((r) => r.url.endsWith('sub-district/update/sd-1'));
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ success: true, data: {} });
  });
});
