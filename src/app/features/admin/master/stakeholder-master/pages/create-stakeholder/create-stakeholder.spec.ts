import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../../shared/services/common-services/common-service';
import { StakeholderMasterService } from '../../service/stakeholder-master.service';
import { CreateStakeholder } from './create-stakeholder';

describe('CreateStakeholder', () => {
  let component: CreateStakeholder;
  let fixture: ComponentFixture<CreateStakeholder>;

  beforeEach(async () => {
    const commonServiceStub = {
      getStateDropdown: () => of({ body: { success: true, data: [{ id: 's-1', stateName: 'Uttarakhand' }] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [{ id: 'd-1', name: 'Dehradun' }] } }),
    };

    const stakeholderServiceStub = {
      createStakeholder: () => of({ body: { success: true, data: {} } }),
      updateStakeholder: () => of({ body: { success: true, data: {} } }),
      getStakeholderById: () => of({ body: { success: true, data: {} } }),
    };

    await TestBed.configureTestingModule({
      imports: [CreateStakeholder],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: BsModalRef, useValue: { hide: () => {} } },
        { provide: CommonService, useValue: commonServiceStub },
        { provide: StakeholderMasterService, useValue: stakeholderServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateStakeholder);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should build strict Stakeholder-only payload', () => {
    expect(component).toBeTruthy();

    component['fullName'].set('Anita Joshi');
    component['email'].set('anita@ngo.org');
    component['username'].set('anita_stakeholder');
    component['password'].set('Password@123');
    component['confirmPassword'].set('Password@123');
    component['phoneNumber'].set('9876543210');
    component['organization'].set('Himalayan Rural Trust');
    component['designation'].set('Program Director');
    component['stateId'].set('s-1');
    component['districtId'].set('');

    const payload = component.buildCreatePayload();
    expect(Object.keys(payload).sort()).toEqual([
      'confirmPassword',
      'designation',
      'districtId',
      'email',
      'fullName',
      'organization',
      'password',
      'phoneNumber',
      'stateId',
      'status',
      'username',
    ]);
    expect(payload.districtId).toBeNull();
  });

  it('should pre-select state and district dropdowns when editing', () => {
    const editFixture = TestBed.createComponent(CreateStakeholder);
    const editComp = editFixture.componentInstance;
    editComp.editData = {
      id: 'stk-1',
      roleId: 'role-stk',
      fullName: 'Anita Joshi',
      email: 'anita@ngo.org',
      username: 'anita_stakeholder',
      phoneNumber: '9876543210',
      organization: 'Himalayan Rural Trust',
      designation: 'Program Director',
      stateId: 's-1',
      districtId: 'd-1',
      status: true,
      is_deleted: false,
    };
    editFixture.detectChanges();

    expect(editComp['stateId']()).toBe('s-1');
    expect(editComp['districtId']()).toBe('d-1');
    expect(editComp['organization']()).toBe('Himalayan Rural Trust');
  });
});
