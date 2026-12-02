import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { GramPanchayatMasterService } from './gram-panchayat-master.service';

describe('GramPanchayatMasterService', () => {
  let service: GramPanchayatMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    service = TestBed.inject(GramPanchayatMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
