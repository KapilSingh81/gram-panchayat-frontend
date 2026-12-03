import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { VillageMasterService } from './village-master.service';

describe('VillageMasterService', () => {
  let service: VillageMasterService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VillageMasterService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should pass blockId and/or gramPanchayatId to village/list', () => {
    service.getVillageList({ blockId: 'b-1' }).subscribe();
    const reqBlock = httpMock.expectOne(
      (req) =>
        req.url.endsWith('village/list') &&
        req.params.get('blockId') === 'b-1' &&
        !req.params.has('gramPanchayatId'),
    );
    expect(reqBlock.request.method).toBe('GET');
    reqBlock.flush({ success: true, data: [] });

    service.getVillageList({ blockId: 'b-1', gramPanchayatId: 'gp-1' }).subscribe();
    const reqBoth = httpMock.expectOne(
      (req) =>
        req.url.endsWith('village/list') &&
        req.params.get('blockId') === 'b-1' &&
        req.params.get('gramPanchayatId') === 'gp-1',
    );
    expect(reqBoth.request.method).toBe('GET');
    reqBoth.flush({ success: true, data: [] });
  });
});
