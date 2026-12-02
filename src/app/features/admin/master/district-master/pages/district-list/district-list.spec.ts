import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { DistrictList } from './district-list';

describe('DistrictList', () => {
  let component: DistrictList;
  let fixture: ComponentFixture<DistrictList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DistrictList],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(DistrictList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
