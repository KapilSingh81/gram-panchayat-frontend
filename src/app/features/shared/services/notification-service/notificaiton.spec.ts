import { TestBed } from '@angular/core/testing';
import { provideToastr } from 'ngx-toastr';

import { NotificationService } from './notificaiton';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideToastr()],
    });
    service = TestBed.inject(NotificationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
