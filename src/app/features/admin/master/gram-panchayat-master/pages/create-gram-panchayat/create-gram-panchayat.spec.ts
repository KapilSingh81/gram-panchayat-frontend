import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { CreateGramPanchayat } from './create-gram-panchayat';

describe('CreateGramPanchayat', () => {
  let component: CreateGramPanchayat;
  let fixture: ComponentFixture<CreateGramPanchayat>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateGramPanchayat],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateGramPanchayat);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should select state, district, sub-district, block, and status dropdown values when editing', async () => {
    const editFixture = TestBed.createComponent(CreateGramPanchayat);
    const editComp = editFixture.componentInstance;
    editComp.initialStateId = 'state-1';
    editComp.stateOptions = [{ id: 'state-1', stateName: 'Uttarakhand' }];
    editComp.districtOptions = [{ id: 'dist-1', name: 'Dehradun', stateId: 'state-1' }];
    editComp.subDistrictOptions = [{ id: 'sd-1', name: 'Dehradun Tehsil', districtId: 'dist-1' }];
    editComp.blockOptions = [
      { id: 'block-1', name: 'Raipur', subDistrictId: 'sd-1' },
      { id: 'block-2', name: 'Doiwala', subDistrictId: 'sd-1' },
    ];
    editComp.editData = {
      id: 'gp-1',
      name: 'Asthal',
      blockId: 'block-2',
      status: false,
      is_deleted: false,
      createdAt: '',
      updatedAt: '',
      block: { id: 'block-2', name: 'Doiwala', subDistrictId: 'sd-1', districtId: 'dist-1' },
    };
    editFixture.detectChanges();
    await editFixture.whenStable();

    const stateSelect = editFixture.nativeElement.querySelector('#gp-state') as HTMLSelectElement;
    const districtSelect = editFixture.nativeElement.querySelector('#gp-district') as HTMLSelectElement;
    const subDistrictSelect = editFixture.nativeElement.querySelector('#gp-sub-district') as HTMLSelectElement;
    const blockSelect = editFixture.nativeElement.querySelector('#gp-block') as HTMLSelectElement;
    const statusSelect = editFixture.nativeElement.querySelector('#gp-status') as HTMLSelectElement;
    expect(stateSelect.value).toBe('state-1');
    expect(districtSelect.value).toBe('dist-1');
    expect(subDistrictSelect.value).toBe('sd-1');
    expect(blockSelect.value).toBe('block-2');
    expect(statusSelect.value).toBe('false');
  });
});
