import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../../shared/services/common-services/common-service';
import { SpocMasterService } from '../../service/spoc-master.service';
import { CreateSpoc } from './create-spoc';

describe('CreateSpoc', () => {
  let component: CreateSpoc;
  let fixture: ComponentFixture<CreateSpoc>;

  beforeEach(async () => {
    const commonServiceStub = {
      getStateDropdown: () => of({ body: { success: true, data: [{ id: 's-1', stateName: 'Uttarakhand' }] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [{ id: 'd-1', name: 'Dehradun' }] } }),
      getSubDistrictDropdown: () => of({ body: { success: true, data: [{ id: 'sd-1', name: 'Dehradun Tehsil' }] } }),
      getBlockDropdown: () => of({ body: { success: true, data: [{ id: 'b-1', name: 'Raipur' }] } }),
      getGramPanchayatDropdown: () => of({ body: { success: true, data: [{ id: 'gp-1', name: 'Asthal' }] } }),
      getVillageDropdown: () =>
        of({
          body: {
            success: true,
            data: [
              { id: 'v-1', name: 'Bajhet' },
              { id: 'v-2', name: 'Kothal' },
            ],
          },
        }),
    };

    const spocServiceStub = {
      createSpoc: () => of({ body: { success: true, data: {} } }),
      updateSpoc: () => of({ body: { success: true, data: {} } }),
      getSpocById: () => of({ body: { success: true, data: {} } }),
    };

    await TestBed.configureTestingModule({
      imports: [CreateSpoc],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: BsModalRef, useValue: { hide: () => {} } },
        { provide: CommonService, useValue: commonServiceStub },
        { provide: SpocMasterService, useValue: spocServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateSpoc);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and keep SPOC-only keys in create payload', () => {
    expect(component).toBeTruthy();

    component['fullName'].set('Ramesh Negi');
    component['email'].set('ramesh@gp.in');
    component['username'].set('ramesh_spoc');
    component['password'].set('Password@123');
    component['confirmPassword'].set('Password@123');
    component['phoneNumber'].set('9876543210');
    component['spocType'].set('SINGLE');
    component['stateId'].set('s-1');
    component['districtId'].set('d-1');
    component['subDistrictId'].set('sd-1');
    component['blockId'].set('b-1');
    component['gramPanchayatId'].set('gp-1');
    component['villageIds'].set(['v-1']);

    const payload = component.buildCreatePayload();
    expect(Object.keys(payload).sort()).toEqual([
      'blockId',
      'confirmPassword',
      'districtId',
      'email',
      'fullName',
      'gramPanchayatId',
      'password',
      'phoneNumber',
      'spocType',
      'stateId',
      'status',
      'subDistrictId',
      'username',
      'villageIds',
    ]);
  });

  it('should pre-select cascading dropdowns and villages in edit mode', () => {
    const editFixture = TestBed.createComponent(CreateSpoc);
    const editComp = editFixture.componentInstance;
    editComp.editData = {
      id: 'spoc-1',
      roleId: 'role-spoc',
      fullName: 'Meera Bisht',
      email: 'meera@gp.in',
      username: 'meera_spoc',
      phoneNumber: '9876500000',
      spocType: 'MULTIPLE',
      stateId: 's-1',
      districtId: 'd-1',
      subDistrictId: 'sd-1',
      blockId: 'b-1',
      gramPanchayatId: 'gp-1',
      villageIds: ['v-1', 'v-2'],
      status: true,
      is_deleted: false,
    };
    editFixture.detectChanges();

    expect(editComp['stateId']()).toBe('s-1');
    expect(editComp['districtId']()).toBe('d-1');
    expect(editComp['subDistrictId']()).toBe('sd-1');
    expect(editComp['blockId']()).toBe('b-1');
    expect(editComp['gramPanchayatId']()).toBe('gp-1');
    expect(editComp['villageIds']()).toEqual(['v-1', 'v-2']);
  });
});
