import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { CreateBlock } from './create-block';

describe('CreateBlock', () => {
  let component: CreateBlock;
  let fixture: ComponentFixture<CreateBlock>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateBlock],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateBlock);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should select state, district, and status dropdown values when editing', async () => {
    const editFixture = TestBed.createComponent(CreateBlock);
    const editComp = editFixture.componentInstance;
    editComp.stateOptions = [{ id: 'state-1', stateName: 'Uttarakhand' }];
    editComp.districtOptions = [
      { id: 'dist-1', name: 'Dehradun', stateId: 'state-1' },
      { id: 'dist-2', name: 'Haridwar', stateId: 'state-1' },
    ];
    editComp.editData = {
      id: 'block-1',
      name: 'Roorkee',
      districtId: 'dist-2',
      status: false,
      is_deleted: false,
      createdAt: '',
      updatedAt: '',
      district: { id: 'dist-2', name: 'Haridwar', stateId: 'state-1' },
    };
    editFixture.detectChanges();
    await editFixture.whenStable();

    const stateSelect = editFixture.nativeElement.querySelector('#block-state') as HTMLSelectElement;
    const districtSelect = editFixture.nativeElement.querySelector('#block-district') as HTMLSelectElement;
    const statusSelect = editFixture.nativeElement.querySelector('#block-status') as HTMLSelectElement;
    expect(stateSelect.value).toBe('state-1');
    expect(districtSelect.value).toBe('dist-2');
    expect(statusSelect.value).toBe('false');
  });
});
