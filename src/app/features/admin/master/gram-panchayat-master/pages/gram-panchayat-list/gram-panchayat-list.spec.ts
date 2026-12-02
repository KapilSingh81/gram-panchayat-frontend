import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { GramPanchayatList } from './gram-panchayat-list';

describe('GramPanchayatList', () => {
  let component: GramPanchayatList;
  let fixture: ComponentFixture<GramPanchayatList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GramPanchayatList],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(GramPanchayatList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
