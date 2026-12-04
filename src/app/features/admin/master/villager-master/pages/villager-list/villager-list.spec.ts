import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BsModalService } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../../shared/services/common-services/common-service';
import { VillagerMasterService } from '../../service/villager-master.service';
import { VillagerList } from './villager-list';

describe('VillagerList', () => {
  let component: VillagerList;
  let fixture: ComponentFixture<VillagerList>;

  beforeEach(async () => {
    const commonServiceStub = {
      getStateDropdown: () => of({ body: { success: true, data: [] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [] } }),
      getSubDistrictDropdown: () => of({ body: { success: true, data: [] } }),
      getBlockDropdown: () => of({ body: { success: true, data: [] } }),
      getGramPanchayatDropdown: () => of({ body: { success: true, data: [] } }),
      getVillageDropdown: () => of({ body: { success: true, data: [] } }),
    };

    const villagerServiceStub = {
      getVillagerList: () =>
        of({
          body: {
            success: true,
            data: [
              {
                id: 'vil-1',
                roleId: 'r-3',
                villagerCode: 'VIL-001',
                fullName: 'Kamlesh Rawat',
                firstName: 'Kamlesh',
                lastName: 'Rawat',
                fatherHusbandName: 'Harish Rawat',
                gender: 'MALE',
                age: 34,
                category: 'General',
                aadharNumber: '123456789012',
                phoneNumber: '9876543210',
                stateId: 's-1',
                districtId: 'd-1',
                blockId: 'b-1',
                gramPanchayatId: 'gp-1',
                villageId: 'v-1',
                village: { id: 'v-1', name: 'Bajhet' },
                status: true,
                is_deleted: false,
              },
            ],
          },
        }),
      deleteVillager: () => of({ body: { success: true } }),
    };

    await TestBed.configureTestingModule({
      imports: [VillagerList],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: BsModalService, useValue: { show: () => ({ hide: () => {} }) } },
        { provide: CommonService, useValue: commonServiceStub },
        { provide: VillagerMasterService, useValue: villagerServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VillagerList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load villager records on init', () => {
    expect(component).toBeTruthy();
    expect(component['villagers']().length).toBe(1);
    expect(component['villagers']()[0].villagerCode).toBe('VIL-001');
  });
});
