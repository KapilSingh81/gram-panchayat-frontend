import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { CreateState } from './create-state';

describe('CreateState', () => {
  let component: CreateState;
  let fixture: ComponentFixture<CreateState>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateState],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateState);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should populate state_code when editing', async () => {
    const editFixture = TestBed.createComponent(CreateState);
    const editComp = editFixture.componentInstance;
    editComp.editData = {
      id: 'state-1',
      countryId: 'c-1',
      stateName: 'Uttarakhand',
      state_code: '05',
      status: true,
      is_deleted: false,
      createdAt: '',
      updatedAt: '',
    };
    editFixture.detectChanges();
    await editFixture.whenStable();

    const codeInput = editFixture.nativeElement.querySelector('#state-code') as HTMLInputElement;
    expect(codeInput.value).toBe('05');
  });
});
