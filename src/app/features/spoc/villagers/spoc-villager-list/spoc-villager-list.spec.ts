import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BsModalService } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { VillagerMasterService } from '../../../admin/master/villager-master/service/villager-master.service';
import { SpocService } from '../../services/spoc.service';
import { SpocVillagerList } from './spoc-villager-list';

describe('SpocVillagerList', () => {
  let component: SpocVillagerList;
  let fixture: ComponentFixture<SpocVillagerList>;

  beforeEach(async () => {
    const spocServiceStub = {
      getSpocVillages: () =>
        of({
          body: {
            success: true,
            data: [{ id: 'v-1', name: 'Rampur', village_code: 'V001' }],
          },
        }),
      getSpocVillagersList: () =>
        of({
          body: {
            success: true,
            data: [
              {
                id: 'vil-1',
                roleId: 'r-vil',
                villagerCode: 'VIL-101',
                fullName: 'Kamlesh Rawat',
                firstName: 'Kamlesh',
                lastName: 'Rawat',
                fatherHusbandName: 'Harish Rawat',
                gender: 'MALE',
                age: 34,
                category: 'General',
                aadharNumber: '********9012',
                phoneNumber: '******3210',
                villageId: 'v-1',
                village: { id: 'v-1', name: 'Rampur' },
                status: true,
                is_deleted: false,
              },
            ],
          },
        }),
    };

    const villagerServiceStub = {
      deleteVillager: () => of({ body: { success: true } }),
    };

    await TestBed.configureTestingModule({
      imports: [SpocVillagerList],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: BsModalService, useValue: { show: () => ({ hide: () => {} }) } },
        { provide: SpocService, useValue: spocServiceStub },
        { provide: VillagerMasterService, useValue: villagerServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpocVillagerList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and display SPOC scoped villagers', () => {
    expect(component).toBeTruthy();
    expect(component['villagers']().length).toBe(1);
    expect(component['villagers']()[0].fullName).toBe('Kamlesh Rawat');
    expect(fixture.nativeElement.textContent).toContain('VIL-101');
  });
});
