import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { VillageList } from './village-list';

describe('VillageList', () => {
  let component: VillageList;
  let fixture: ComponentFixture<VillageList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VillageList],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(VillageList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
