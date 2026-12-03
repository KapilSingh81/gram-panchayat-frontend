import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SearchableSelect } from './searchable-select';

@Component({
  imports: [SearchableSelect],
  template: `
    <app-searchable-select
      [options]="options()"
      [value]="selected()"
      [placeholder]="'Select District'"
      [searchPlaceholder]="'Search district...'"
      [disabled]="disabled()"
      [loading]="loading()"
      [loadingText]="'Loading districts...'"
      (valueChange)="selected.set($event)"
    />
  `,
})
class TestHostComponent {
  options = signal<any[]>([
    { id: 'd-1', districtName: 'Dehradun' },
    { id: 'd-2', name: 'Haridwar' },
    { id: 'd-3', label: 'Nainital' },
  ]);
  selected = signal<string>('');
  disabled = signal<boolean>(false);
  loading = signal<boolean>(false);
}

describe('SearchableSelect', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should display placeholder initially and selected option label when value is set', () => {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-haspopup="listbox"]');
    expect(trigger.textContent?.trim()).toContain('Select District');

    host.selected.set('d-2');
    fixture.detectChanges();
    expect(trigger.textContent?.trim()).toContain('Haridwar');
  });

  it('should filter options by search query and emit valueChange on selection', () => {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-haspopup="listbox"]');
    trigger.click();
    fixture.detectChanges();

    const searchInput: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
    expect(searchInput).toBeTruthy();

    searchInput.value = 'naini';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const options: HTMLLIElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('ul[role="listbox"] li[role="option"]'),
    );
    expect(options.length).toBe(1);
    expect(options[0].textContent?.trim()).toContain('Nainital');

    options[0].click();
    fixture.detectChanges();

    expect(host.selected()).toBe('d-3');
    expect(fixture.nativeElement.querySelector('ul[role="listbox"]')).toBeNull();
  });

  it('should show empty-state message when search matches nothing', () => {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-haspopup="listbox"]');
    trigger.click();
    fixture.detectChanges();

    const searchInput: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
    searchInput.value = 'zzzzz';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const listText = fixture.nativeElement.querySelector('ul[role="listbox"]')?.textContent ?? '';
    expect(listText).toContain('No matching options found');
  });

  it('should clear selection when clear button is clicked', () => {
    host.selected.set('d-1');
    fixture.detectChanges();

    const clearBtn: HTMLElement = fixture.nativeElement.querySelector('[aria-label="Clear selection"]');
    expect(clearBtn).toBeTruthy();
    clearBtn.click();
    fixture.detectChanges();

    expect(host.selected()).toBe('');
  });

  it('should not open when disabled or loading', () => {
    host.disabled.set(true);
    fixture.detectChanges();
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-haspopup="listbox"]');
    trigger.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('ul[role="listbox"]')).toBeNull();

    host.disabled.set(false);
    host.loading.set(true);
    fixture.detectChanges();
    expect(trigger.textContent?.trim()).toContain('Loading districts...');
    trigger.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('ul[role="listbox"]')).toBeNull();
  });
});
