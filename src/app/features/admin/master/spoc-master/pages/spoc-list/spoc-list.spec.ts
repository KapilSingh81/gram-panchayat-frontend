import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BsModalService } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../../shared/services/common-services/common-service';
import { SpocMasterService } from '../../service/spoc-master.service';
import { SpocList } from './spoc-list';

describe('SpocList', () => {
  let component: SpocList;
  let fixture: ComponentFixture<SpocList>;

  beforeEach(async () => {
    const commonServiceStub = {
      getStateDropdown: () => of({ body: { success: true, data: [] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [] } }),
      getSubDistrictDropdown: () => of({ body: { success: true, data: [] } }),
      getBlockDropdown: () => of({ body: { success: true, data: [] } }),
      getGramPanchayatDropdown: () => of({ body: { success: true, data: [] } }),
      getVillageDropdown: () => of({ body: { success: true, data: [] } }),
    };

    const spocServiceStub = {
      getSpocList: () =>
        of({
          body: {
            success: true,
            data: [
              {
                id: 'spoc-1',
                roleId: 'r-1',
                fullName: 'Ramesh Negi',
                email: 'ramesh@gp.in',
                username: 'ramesh_spoc',
                phoneNumber: '9876543210',
                stateId: 's-1',
                districtId: 'd-1',
                blockId: 'b-1',
                gramPanchayatId: 'gp-1',
                spocType: 'SINGLE',
                villageIds: ['v-1'],
                villages: [{ id: 'v-1', name: 'Bajhet' }],
                status: true,
                is_deleted: false,
              },
            ],
          },
        }),
      deleteSpoc: () => of({ body: { success: true } }),
    };

    await TestBed.configureTestingModule({
      imports: [SpocList],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: BsModalService, useValue: { show: () => ({ hide: () => {} }) } },
        { provide: CommonService, useValue: commonServiceStub },
        { provide: SpocMasterService, useValue: spocServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpocList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load SPOC records on init', () => {
    expect(component).toBeTruthy();
    expect(component['spocs']().length).toBe(1);
    expect(component['spocs']()[0].fullName).toBe('Ramesh Negi');
  });
});
