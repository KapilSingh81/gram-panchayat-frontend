import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { VillagerMasterService } from './villager-master.service';

describe('VillagerMasterService', () => {
  let service: VillagerMasterService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VillagerMasterService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch villager list with role=villager and optional location params', () => {
    service
      .getVillagerList({ stateId: 's-1', villageId: 'v-1' })
      .subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url.endsWith('user/list') &&
        r.params.get('role') === 'villager' &&
        r.params.get('stateId') === 's-1' &&
        r.params.get('villageId') === 'v-1',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [] });
  });

  it('should post FormData to user/villager/create', () => {
    const fd = new FormData();
    fd.append('firstName', 'Kamlesh');
    fd.append('lastName', 'Rawat');

    service.createVillager(fd).subscribe();

    const req = httpMock.expectOne((r) => r.url.endsWith('user/villager/create'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    req.flush({ success: true, data: { id: 'vil-1' } });
  });
});
