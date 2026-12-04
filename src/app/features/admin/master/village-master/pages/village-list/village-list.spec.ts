import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { CommonService } from '../../../../../shared/services/common-services/common-service';
import { VillageMasterService } from '../../service/village-master.service';

import { VillageList } from './village-list';

describe('VillageList', () => {
  let component: VillageList;
  let fixture: ComponentFixture<VillageList>;
  let villageServiceSpy: { getVillageList: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    villageServiceSpy = {
      getVillageList: vi.fn(() => of({ body: { success: true, data: [] } })),
    };

    const commonServiceStub = {
      getStateDropdown: () => of({ body: { success: true, data: [] } }),
      getDistrictDropdown: () => of({ body: { success: true, data: [] } }),
      getSubDistrictDropdown: () => of({ body: { success: true, data: [] } }),
      getBlockDropdown: () => of({ body: { success: true, data: [] } }),
      getGramPanchayatDropdown: () => of({ body: { success: true, data: [] } }),
    };

    await TestBed.configureTestingModule({
      imports: [VillageList],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideToastr(),
        { provide: CommonService, useValue: commonServiceStub },
        { provide: VillageMasterService, useValue: villageServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VillageList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load villages when block is selected and refine when gram panchayat is selected', () => {
    component.onBlockChange('block-1');
    expect(villageServiceSpy.getVillageList).toHaveBeenCalledWith({
      blockId: 'block-1',
      gramPanchayatId: undefined,
    });

    component.onGramPanchayatChange('gp-2');
    expect(villageServiceSpy.getVillageList).toHaveBeenCalledWith({
      blockId: 'block-1',
      gramPanchayatId: 'gp-2',
    });
  });
});
