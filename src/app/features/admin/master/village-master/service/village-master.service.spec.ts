import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { VillageMasterService } from './village-master.service';

describe('VillageMasterService', () => {
  let service: VillageMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    service = TestBed.inject(VillageMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
