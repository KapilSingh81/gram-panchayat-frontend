import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideToastr } from 'ngx-toastr';

import { BlockList } from './block-list';

describe('BlockList', () => {
  let component: BlockList;
  let fixture: ComponentFixture<BlockList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BlockList],
      providers: [provideRouter([]), provideHttpClient(), provideToastr()],
    }).compileComponents();

    fixture = TestBed.createComponent(BlockList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
