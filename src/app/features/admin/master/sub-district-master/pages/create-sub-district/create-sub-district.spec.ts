import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { CreateSubDistrict } from './create-sub-district';

describe('CreateSubDistrict', () => {
  let component: CreateSubDistrict;
  let fixture: ComponentFixture<CreateSubDistrict>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateSubDistrict],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateSubDistrict);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should populate state, district, sub_district_code, and status when editing', async () => {
    const editFixture = TestBed.createComponent(CreateSubDistrict);
    const editComp = editFixture.componentInstance;
    editComp.stateOptions = [{ id: 'state-1', stateName: 'Andhra Pradesh' }];
    editComp.districtOptions = [
      { id: 'dist-1', name: 'Alluri Sitarama Raju', stateId: 'state-1' },
    ];
    editComp.editData = {
      id: 'sd-1',
      districtId: 'dist-1',
      name: 'Addateegala',
      sub_district_code: '4887',
      status: false,
      is_deleted: false,
      createdAt: '',
      updatedAt: '',
      district: { id: 'dist-1', name: 'Alluri Sitarama Raju', stateId: 'state-1' },
    };
    editFixture.detectChanges();
    await editFixture.whenStable();

    const stateSelect = editFixture.nativeElement.querySelector('#sub-district-state') as HTMLButtonElement;
    const districtSelect = editFixture.nativeElement.querySelector('#sub-district-district') as HTMLButtonElement;
    const codeInput = editFixture.nativeElement.querySelector('#sub-district-code') as HTMLInputElement;
    const statusSelect = editFixture.nativeElement.querySelector('#sub-district-status') as HTMLSelectElement;
    expect(stateSelect.value).toBe('state-1');
    expect(districtSelect.value).toBe('dist-1');
    expect(codeInput.value).toBe('4887');
    expect(statusSelect.value).toBe('false');
  });
});
