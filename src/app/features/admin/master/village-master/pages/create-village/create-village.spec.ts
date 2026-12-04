import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { VillageMasterService } from '../../service/village-master.service';
import { CreateVillage } from './create-village';

describe('CreateVillage', () => {
  let component: CreateVillage;
  let fixture: ComponentFixture<CreateVillage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateVillage],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateVillage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should select state, district, sub-district, block, gram panchayat, village_code, and status dropdown values when editing', async () => {
    const editFixture = TestBed.createComponent(CreateVillage);
    const editComp = editFixture.componentInstance;
    editComp.initialStateId = 'state-1';
    editComp.initialDistrictId = 'dist-1';
    editComp.stateOptions = [{ id: 'state-1', stateName: 'Uttarakhand' }];
    editComp.districtOptions = [{ id: 'dist-1', name: 'Dehradun', stateId: 'state-1' }];
    editComp.subDistrictOptions = [{ id: 'sd-1', name: 'Dehradun Tehsil', districtId: 'dist-1' }];
    editComp.blockOptions = [{ id: 'block-1', name: 'Raipur', subDistrictId: 'sd-1' }];
    editComp.gramPanchayatOptions = [
      { id: 'gp-1', name: 'Asthal', blockId: 'block-1' },
      { id: 'gp-2', name: 'Maldevta', blockId: 'block-1' },
    ];
    editComp.editData = {
      id: 'vil-1',
      name: 'Bajhet',
      village_code: 'VIL-585',
      gramPanchayatId: 'gp-2',
      malePopulation: 1300,
      femalePopulation: 1200,
      area: 15.5,
      totalHospital: 2,
      totalSchool: 4,
      primarySchool: 2,
      secondarySchool: 2,
      totalRoads: 5,
      totalShops: 12,
      crops: ['Wheat'],
      diseases: ['Malaria'],
      status: false,
      is_deleted: false,
      createdAt: '',
      updatedAt: '',
      gramPanchayat: {
        id: 'gp-2',
        name: 'Maldevta',
        blockId: 'block-1',
        block: { id: 'block-1', name: 'Raipur', subDistrictId: 'sd-1' },
      },
    };
    editFixture.detectChanges();
    await editFixture.whenStable();

    const stateSelect = editFixture.nativeElement.querySelector('#village-state') as HTMLSelectElement;
    const districtSelect = editFixture.nativeElement.querySelector('#village-district') as HTMLSelectElement;
    const subDistrictSelect = editFixture.nativeElement.querySelector('#village-sub-district') as HTMLSelectElement;
    const blockSelect = editFixture.nativeElement.querySelector('#village-block') as HTMLSelectElement;
    const gpSelect = editFixture.nativeElement.querySelector('#village-gp') as HTMLSelectElement;
    const codeInput = editFixture.nativeElement.querySelector('#village-code') as HTMLInputElement;
    const statusSelect = editFixture.nativeElement.querySelector('#village-status') as HTMLSelectElement;
    expect(stateSelect.value).toBe('state-1');
    expect(districtSelect.value).toBe('dist-1');
    expect(subDistrictSelect.value).toBe('sd-1');
    expect(blockSelect.value).toBe('block-1');
    expect(gpSelect.value).toBe('gp-2');
    expect(codeInput.value).toBe('VIL-585');
    expect(statusSelect.value).toBe('false');
  });

  it('should allow creating a village with only blockId selected (without gramPanchayatId)', () => {
    const createFixture = TestBed.createComponent(CreateVillage);
    const createComp = createFixture.componentInstance;
    createComp['blockId'].set('block-1');
    createComp['villageName'].set('Direct Block Village');
    createFixture.detectChanges();

    const villageService = TestBed.inject(VillageMasterService);
    const createSpy = vi
      .spyOn(villageService, 'createVillage')
      .mockReturnValue({ subscribe: () => {} } as any);

    createComp.onSubmit(new Event('submit'));

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        blockId: 'block-1',
        name: 'Direct Block Village',
      }),
    );
    expect(createSpy.mock.calls[0][0].gramPanchayatId).toBeUndefined();
  });
});
