import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../../shared/services/common-services/common-service';
import { VillagerMasterService } from '../../service/villager-master.service';
import { CreateVillager } from './create-villager';

describe('CreateVillager', () => {
  let component: CreateVillager;
  let fixture: ComponentFixture<CreateVillager>;

  beforeEach(async () => {
    const commonServiceStub = {
      getStateDropdown: () => of({ body: { success: true, data: [{ id: 's-1', stateName: 'Uttarakhand' }] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [{ id: 'd-1', name: 'Dehradun' }] } }),
      getSubDistrictDropdown: () => of({ body: { success: true, data: [{ id: 'sd-1', name: 'Dehradun Tehsil' }] } }),
      getBlockDropdown: () => of({ body: { success: true, data: [{ id: 'b-1', name: 'Raipur' }] } }),
      getGramPanchayatDropdown: () => of({ body: { success: true, data: [{ id: 'gp-1', name: 'Asthal' }] } }),
      getVillageDropdown: () => of({ body: { success: true, data: [{ id: 'v-1', name: 'Bajhet' }] } }),
    };

    const villagerServiceStub = {
      createVillager: () => of({ body: { success: true, data: {} } }),
      updateVillager: () => of({ body: { success: true, data: {} } }),
      getVillagerById: () => of({ body: { success: true, data: {} } }),
    };

    await TestBed.configureTestingModule({
      imports: [CreateVillager],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: BsModalRef, useValue: { hide: () => {} } },
        { provide: CommonService, useValue: commonServiceStub },
        { provide: VillagerMasterService, useValue: villagerServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateVillager);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should build strict Villager JSON payload without SPOC/Stakeholder fields', () => {
    expect(component).toBeTruthy();

    component['villagerIdFormat'].set('AUTO');
    component['firstName'].set('Kamlesh');
    component['lastName'].set('Rawat');
    component['fatherHusbandName'].set('Harish Rawat');
    component['gender'].set('MALE');
    component['category'].set('General');
    component['aadharNumber'].set('123456789012');
    component['phoneNumber'].set('9876543210');
    component['stateId'].set('s-1');
    component['districtId'].set('d-1');
    component['blockId'].set('b-1');
    component['gramPanchayatId'].set('gp-1');
    component['villageId'].set('v-1');

    const payload: Record<string, any> = component.buildPayload();
    expect(payload['villagerIdFormat']).toBe('AUTO');
    expect(payload['villagerCode']).toBeUndefined();
    expect(payload['firstName']).toBe('Kamlesh');
    expect(payload['organization']).toBeUndefined();
    expect(payload['spocType']).toBeUndefined();
    expect(payload['villageIds']).toBeUndefined();
  });

  it('should pre-select all 6 location dropdowns when editing villager', () => {
    const editFixture = TestBed.createComponent(CreateVillager);
    const editComp = editFixture.componentInstance;
    editComp.editData = {
      id: 'vil-1',
      roleId: 'role-vil',
      villagerCode: 'VIL-001',
      fullName: 'Kamlesh Rawat',
      firstName: 'Kamlesh',
      lastName: 'Rawat',
      fatherHusbandName: 'Harish Rawat',
      gender: 'MALE',
      category: 'General',
      aadharNumber: '123456789012',
      phoneNumber: '9876543210',
      stateId: 's-1',
      districtId: 'd-1',
      subDistrictId: 'sd-1',
      blockId: 'b-1',
      gramPanchayatId: 'gp-1',
      villageId: 'v-1',
      status: true,
      is_deleted: false,
    };
    editFixture.detectChanges();

    expect(editComp['stateId']()).toBe('s-1');
    expect(editComp['districtId']()).toBe('d-1');
    expect(editComp['subDistrictId']()).toBe('sd-1');
    expect(editComp['blockId']()).toBe('b-1');
    expect(editComp['gramPanchayatId']()).toBe('gp-1');
    expect(editComp['villageId']()).toBe('v-1');
  });

  it('should load villages when block is selected even before gram panchayat is chosen', () => {
    const commonService = TestBed.inject(CommonService);
    const villageDdlSpy = vi.spyOn(commonService, 'getVillageDropdown');

    component.onBlockChange('b-1');
    expect(villageDdlSpy).toHaveBeenCalledWith({ blockId: 'b-1' });

    component.onGramPanchayatChange('gp-1');
    expect(villageDdlSpy).toHaveBeenCalledWith({ blockId: 'b-1', gramPanchayatId: 'gp-1' });
  });
});
