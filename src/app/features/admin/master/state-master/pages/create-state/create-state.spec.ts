import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { CreateState } from './create-state';

describe('CreateState', () => {
  let component: CreateState;
  let fixture: ComponentFixture<CreateState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateState],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateState);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
