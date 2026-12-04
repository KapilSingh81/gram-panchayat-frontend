import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CommonService } from './common-service';

describe('CommonService', () => {
  let service: CommonService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CommonService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should call common/sub-district-ddl with districtId and common/block-ddl with subDistrictId', () => {
    service.getSubDistrictDropdown('dist-1').subscribe();
    const reqSubDist = httpMock.expectOne(
      (req) =>
        req.url.endsWith('common/sub-district-ddl') &&
        req.params.get('districtId') === 'dist-1',
    );
    expect(reqSubDist.request.method).toBe('GET');
    reqSubDist.flush({ success: true, data: [] });

    service.getBlockDropdown('sd-1').subscribe();
    const reqBlock = httpMock.expectOne(
      (req) =>
        req.url.endsWith('common/block-ddl') &&
        req.params.get('subDistrictId') === 'sd-1',
    );
    expect(reqBlock.request.method).toBe('GET');
    reqBlock.flush({ success: true, data: [] });
  });

  it('should call common/village-ddl with blockId, gramPanchayatId, or both', () => {
    service.getVillageDropdown({ blockId: 'block-1' }).subscribe();
    const reqBlockOnly = httpMock.expectOne(
      (req) =>
        req.url.endsWith('common/village-ddl') &&
        req.params.get('blockId') === 'block-1' &&
        !req.params.has('gramPanchayatId'),
    );
    expect(reqBlockOnly.request.method).toBe('GET');
    reqBlockOnly.flush({ success: true, data: [] });

    service.getVillageDropdown({ blockId: 'block-1', gramPanchayatId: 'gp-1' }).subscribe();
    const reqBoth = httpMock.expectOne(
      (req) =>
        req.url.endsWith('common/village-ddl') &&
        req.params.get('blockId') === 'block-1' &&
        req.params.get('gramPanchayatId') === 'gp-1',
    );
    expect(reqBoth.request.method).toBe('GET');
    reqBoth.flush({ success: true, data: [] });
  });
});
