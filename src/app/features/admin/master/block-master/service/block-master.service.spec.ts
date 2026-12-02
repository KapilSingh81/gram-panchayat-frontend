import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { BlockMasterService } from './block-master.service';

describe('BlockMasterService', () => {
  let service: BlockMasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    service = TestBed.inject(BlockMasterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
