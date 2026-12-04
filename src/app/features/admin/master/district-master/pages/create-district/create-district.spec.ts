import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { CreateDistrict } from './create-district';

describe('CreateDistrict', () => {
  let component: CreateDistrict;
  let fixture: ComponentFixture<CreateDistrict>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateDistrict],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateDistrict);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should select state, district_code, and status values when editing', async () => {
    const editFixture = TestBed.createComponent(CreateDistrict);
    const editComp = editFixture.componentInstance;
    editComp.stateOptions = [
      { id: 'state-1', stateName: 'Uttarakhand' },
      { id: 'state-2', stateName: 'Uttar Pradesh' },
    ];
    editComp.editData = {
      id: 'dist-1',
      stateId: 'state-2',
      name: 'Lucknow',
      district_code: '157',
      status: false,
      is_deleted: false,
      createdAt: '',
      updatedAt: '',
    };
    editFixture.detectChanges();
    await editFixture.whenStable();

    const stateSelect = editFixture.nativeElement.querySelector('#district-state') as HTMLSelectElement;
    const codeInput = editFixture.nativeElement.querySelector('#district-code') as HTMLInputElement;
    const statusSelect = editFixture.nativeElement.querySelector('#district-status') as HTMLSelectElement;
    expect(stateSelect.value).toBe('state-2');
    expect(codeInput.value).toBe('157');
    expect(statusSelect.value).toBe('false');
  });
});
