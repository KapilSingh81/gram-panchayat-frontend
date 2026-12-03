import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BsModalService } from 'ngx-bootstrap/modal';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../../shared/services/common-services/common-service';
import { StakeholderMasterService } from '../../service/stakeholder-master.service';
import { StakeholderList } from './stakeholder-list';

describe('StakeholderList', () => {
  let component: StakeholderList;
  let fixture: ComponentFixture<StakeholderList>;

  beforeEach(async () => {
    const commonServiceStub = {
      getStateDropdown: () => of({ body: { success: true, data: [] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [] } }),
    };

    const stakeholderServiceStub = {
      getStakeholderList: () =>
        of({
          body: {
            success: true,
            data: [
              {
                id: 'stk-1',
                roleId: 'r-2',
                fullName: 'Anita Joshi',
                email: 'anita@ngo.org',
                username: 'anita_stk',
                phoneNumber: '9876543210',
                organization: 'Himalayan Rural Trust',
                designation: 'Director',
                stateId: 's-1',
                districtId: 'd-1',
                status: true,
                is_deleted: false,
              },
            ],
          },
        }),
      deleteStakeholder: () => of({ body: { success: true } }),
    };

    await TestBed.configureTestingModule({
      imports: [StakeholderList],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideToastr(),
        { provide: BsModalService, useValue: { show: () => ({ hide: () => {} }) } },
        { provide: CommonService, useValue: commonServiceStub },
        { provide: StakeholderMasterService, useValue: stakeholderServiceStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StakeholderList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load stakeholder records on init', () => {
    expect(component).toBeTruthy();
    expect(component['stakeholders']().length).toBe(1);
    expect(component['stakeholders']()[0].organization).toBe('Himalayan Rural Trust');
  });
});
