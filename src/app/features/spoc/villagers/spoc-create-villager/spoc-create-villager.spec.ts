import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { VillagerMasterService } from '../../../admin/master/villager-master/service/villager-master.service';
import { SpocService } from '../../services/spoc.service';
import { SpocCreateVillager } from './spoc-create-villager';

describe('SpocCreateVillager', () => {
  let component: SpocCreateVillager;
  let fixture: ComponentFixture<SpocCreateVillager>;
  let villagerServiceSpy: {
    createVillager: ReturnType<typeof vi.fn>;
    updateVillager: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    villagerServiceSpy = {
      createVillager: vi.fn(() => of({ status: 201, body: { success: true, data: { id: 'vil-new' } } })),
      updateVillager: vi.fn(() => of({ status: 200, body: { success: true, data: { id: 'vil-1' } } })),
    };

    const spocServiceStub = {
      getSpocVillages: () =>
        of({
          body: {
            success: true,
            data: [{ id: 'v-1', name: 'Rampur', village_code: 'V001' }],
          },
        }),
    };

    await TestBed.configureTestingModule({
      imports: [SpocCreateVillager],
      providers: [
        provideHttpClient(),
        provideToastr(),
        { provide: BsModalRef, useValue: { hide: () => {} } },
        { provide: VillagerMasterService, useValue: villagerServiceSpy },
        { provide: SpocService, useValue: spocServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpocCreateVillager);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should auto-select single assigned village and create villager JSON payload', () => {
    expect(component).toBeTruthy();
    expect(component['villageId']()).toBe('v-1');

    component['firstName'].set('Sita');
    component['lastName'].set('Devi');
    component['fatherHusbandName'].set('Ram Prasad');
    component['gender'].set('FEMALE');
    component['category'].set('General');
    component['aadharNumber'].set('123456789012');
    component['phoneNumber'].set('9876543210');

    component.onSubmit(new Event('submit'));
    expect(villagerServiceSpy.createVillager).toHaveBeenCalled();
    const payload = villagerServiceSpy.createVillager.mock.calls[0][0] as Record<string, any>;
    expect(payload instanceof FormData).toBe(false);
    expect(payload['villageId']).toBe('v-1');
    expect(payload['firstName']).toBe('Sita');
  });

  it('should allow unchanged masked aadhar and phone when editing villager', () => {
    const editFixture = TestBed.createComponent(SpocCreateVillager);
    const editComp = editFixture.componentInstance;
    editComp.assignedVillages = [{ id: 'v-1', name: 'Rampur' }];
    editComp.editData = {
      id: 'vil-1',
      roleId: 'r-vil',
      fullName: 'Kamlesh Rawat',
      firstName: 'Kamlesh',
      lastName: 'Rawat',
      fatherHusbandName: 'Harish Rawat',
      gender: 'MALE',
      category: 'General',
      aadharNumber: '********9012',
      phoneNumber: '******3210',
      stateId: 's-1',
      districtId: 'd-1',
      blockId: 'b-1',
      villageId: 'v-1',
      status: true,
      is_deleted: false,
    };
    editFixture.detectChanges();

    editComp.onSubmit(new Event('submit'));
    expect(villagerServiceSpy.updateVillager).toHaveBeenCalled();
  });
});
