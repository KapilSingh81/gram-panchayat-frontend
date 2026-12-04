import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../../shared/services/common-services/common-service';
import { SubDistrictMasterService } from '../../service/sub-district-master.service';

import { SubDistrictList } from './sub-district-list';

describe('SubDistrictList', () => {
  let component: SubDistrictList;
  let fixture: ComponentFixture<SubDistrictList>;
  let subDistrictServiceSpy: { getSubDistrictList: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    subDistrictServiceSpy = {
      getSubDistrictList: vi.fn(() =>
        of({
          body: {
            success: true,
            data: [
              {
                id: 'sd-1',
                districtId: 'dist-1',
                name: 'Addateegala',
                sub_district_code: '4887',
                status: true,
                is_deleted: false,
                createdAt: '',
                updatedAt: '',
                district: { id: 'dist-1', name: 'Alluri Sitarama Raju', stateId: 'st-1' },
              },
            ],
          },
        }),
      ),
    };

    const commonServiceStub = {
      getStateDropdown: () => of({ body: { success: true, data: [] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [] } }),
    };

    await TestBed.configureTestingModule({
      imports: [SubDistrictList],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideToastr(),
        { provide: CommonService, useValue: commonServiceStub },
        { provide: SubDistrictMasterService, useValue: subDistrictServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SubDistrictList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load sub-districts by districtId and display sub_district_code', () => {
    component.onStateChange('st-1');
    component.onDistrictChange('dist-1');
    fixture.detectChanges();

    expect(subDistrictServiceSpy.getSubDistrictList).toHaveBeenCalledWith('dist-1');
    expect(fixture.nativeElement.textContent).toContain('Addateegala');
    expect(fixture.nativeElement.textContent).toContain('4887');
  });
});
