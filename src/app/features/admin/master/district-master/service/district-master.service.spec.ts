import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { DistrictMasterService } from './district-master.service';

describe('DistrictMasterService', () => {
  let service: DistrictMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    service = TestBed.inject(DistrictMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
