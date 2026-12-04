import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface SearchableSelectOption {
  value: string;
  label: string;
  raw?: unknown;
}

@Component({
  selector: 'app-searchable-select',
  imports: [],
  templateUrl: './searchable-select.html',
  styleUrl: './searchable-select.scss',
  host: {
    class: 'block w-full',
    '[attr.id]': 'null',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
  },
})
export class SearchableSelect implements OnDestroy {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  private readonly triggerBtn = viewChild<ElementRef<HTMLButtonElement>>('triggerBtn');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly optionsList = viewChild<ElementRef<HTMLUListElement>>('optionsList');

  readonly options = input<any[]>([]);
  readonly value = input<string>('');
  readonly placeholder = input<string>('Select...');
  readonly emptyLabel = input<string>('');
  readonly allowEmpty = input<boolean>(true);
  readonly searchPlaceholder = input<string>('Search...');
  readonly noResultsText = input<string>('No matching options found');
  readonly disabled = input<boolean>(false);
  readonly loading = input<boolean>(false);
  readonly loadingText = input<string>('Loading...');
  readonly id = input<string>('');
  readonly ariaLabel = input<string>('');
  readonly triggerClass = input<string>('');
  readonly searchable = input<boolean>(true);
  readonly optionValueKey = input<string>('');
  readonly optionLabelKey = input<string>('');

  readonly valueChange = output<string>();

  protected readonly isOpen = signal<boolean>(false);
  protected readonly searchTerm = signal<string>('');
  protected readonly highlightedIndex = signal<number>(-1);
  protected readonly panelStyles = signal<Record<string, string>>({});

  private scrollListenerCleanup: (() => void) | null = null;
  private resizeListenerCleanup: (() => void) | null = null;

  protected readonly normalizedOptions = computed<SearchableSelectOption[]>(() => {
    const valKey = this.optionValueKey();
    const lblKey = this.optionLabelKey();

    return (this.options() ?? []).map((item) => {
      if (typeof item === 'string' || typeof item === 'number') {
        const str = String(item);
        return { value: str, label: str, raw: item };
      }

      if (item && typeof item === 'object') {
        const rawValue =
          (valKey && item[valKey] !== undefined && item[valKey] !== null ? item[valKey] : undefined) ??
          item.id ??
          item.value ??
          item._id ??
          '';
        const valueStr = String(rawValue);

        const baseLabel =
          (lblKey && item[lblKey] !== undefined && item[lblKey] !== null ? item[lblKey] : undefined) ||
          item.label ||
          item.stateName ||
          item.districtName ||
          item.subDistrictName ||
          item.blockName ||
          item.gramPanchayatName ||
          item.villageName ||
          item.name ||
          valueStr;

        const code =
          item.state_code ??
          item.stateCode ??
          item.district_code ??
          item.districtCode ??
          item.sub_district_code ??
          item.subDistrictCode ??
          item.block_code ??
          item.blockCode ??
          item.village_code ??
          item.villageCode ??
          item.code;

        const baseLabelStr = String(baseLabel);
        const codeStr = code !== undefined && code !== null ? String(code).trim() : '';
        const rawLabel =
          codeStr && !baseLabelStr.includes(codeStr) ? `${baseLabelStr} (${codeStr})` : baseLabelStr;

        return {
          value: valueStr,
          label: rawLabel,
          raw: item,
        };
      }

      return { value: '', label: '', raw: item };
    });
  });

  protected readonly resolvedEmptyLabel = computed(
    () => this.emptyLabel() || this.placeholder(),
  );

  protected readonly selectedOption = computed<SearchableSelectOption | null>(() => {
    const current = this.value();
    if (current === '' || current === null || current === undefined) return null;
    return this.normalizedOptions().find((opt) => opt.value === String(current)) ?? null;
  });

  protected readonly displayText = computed<string>(() => {
    if (this.loading()) return this.loadingText();
    const match = this.selectedOption();
    if (match) return match.label;
    return this.placeholder();
  });

  protected readonly hasValue = computed<boolean>(() => {
    const current = this.value();
    return current !== '' && current !== null && current !== undefined;
  });

  protected readonly filteredOptions = computed<SearchableSelectOption[]>(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const all = this.normalizedOptions();
    if (!term) return all;
    return all.filter((opt) => opt.label.toLowerCase().includes(term));
  });

  protected readonly visibleItems = computed<SearchableSelectOption[]>(() => {
    const filtered = this.filteredOptions();
    const term = this.searchTerm().trim();
    if (this.allowEmpty() && !term) {
      return [{ value: '', label: this.resolvedEmptyLabel() }, ...filtered];
    }
    return filtered;
  });

  protected readonly computedTriggerClass = computed(() =>
    `gp-select flex items-center justify-between gap-2 text-left ${this.triggerClass()}`.trim(),
  );

  protected getOptionRowClasses(item: SearchableSelectOption, index: number): string {
    const isSelected = item.value === this.value();
    const isHighlighted = this.highlightedIndex() === index;
    const base =
      'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors sm:text-sm';

    if (isSelected) {
      return `${base} bg-gp-primary-50 font-semibold text-gp-primary-700 dark:bg-gp-primary-950/50 dark:text-gp-primary-300`;
    }
    if (isHighlighted) {
      return `${base} bg-gp-primary-50/70 text-gp-ink dark:bg-gp-primary-950/35`;
    }
    if (item.value === '') {
      return `${base} text-gp-ink-muted hover:bg-gp-surface-alt`;
    }
    return `${base} text-gp-ink hover:bg-gp-surface-alt`;
  }

  constructor() {
    effect(() => {
      if (this.disabled() || this.loading()) {
        this.close(false);
      }
    });

    this.destroyRef.onDestroy(() => {
      this.detachViewportListeners();
    });
  }

  ngOnDestroy(): void {
    this.detachViewportListeners();
  }

  protected toggle(): void {
    if (this.disabled() || this.loading()) return;
    if (this.isOpen()) {
      this.close(true);
    } else {
      this.open();
    }
  }

  protected open(): void {
    if (this.disabled() || this.loading() || this.isOpen()) return;
    this.searchTerm.set('');
    this.updatePanelPosition();
    this.isOpen.set(true);

    const items = this.visibleItems();
    const selectedIdx = items.findIndex((opt) => opt.value === String(this.value() ?? ''));
    this.highlightedIndex.set(selectedIdx >= 0 ? selectedIdx : items.length > 0 ? 0 : -1);

    this.attachViewportListeners();

    queueMicrotask(() => {
      if (this.searchable()) {
        this.searchInput()?.nativeElement?.focus();
      }
      this.scrollHighlightedIntoView();
    });
  }

  protected close(restoreFocus = false): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.searchTerm.set('');
    this.highlightedIndex.set(-1);
    this.detachViewportListeners();

    if (restoreFocus) {
      queueMicrotask(() => {
        this.triggerBtn()?.nativeElement?.focus();
      });
    }
  }

  protected selectOption(option: SearchableSelectOption): void {
    const nextVal = option.value;
    this.close(true);
    if (nextVal !== String(this.value() ?? '')) {
      this.valueChange.emit(nextVal);
    }
  }

  protected clearSelection(event: Event): void {
    event.stopPropagation();
    if (this.disabled() || this.loading()) return;
    this.close(false);
    if (this.hasValue()) {
      this.valueChange.emit('');
    }
  }

  protected onSearchInput(term: string): void {
    this.searchTerm.set(term);
    const items = this.visibleItems();
    this.highlightedIndex.set(items.length > 0 ? 0 : -1);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.disabled() || this.loading()) return;

    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.isOpen()) {
        this.open();
      } else {
        this.onPanelKeydown(event);
      }
    } else if (event.key === 'Escape' && this.isOpen()) {
      event.preventDefault();
      this.close(true);
    }
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    const items = this.visibleItems();

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        if (items.length === 0) return;
        const next = (this.highlightedIndex() + 1) % items.length;
        this.highlightedIndex.set(next);
        this.scrollHighlightedIntoView();
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        if (items.length === 0) return;
        const curr = this.highlightedIndex();
        const prev = curr <= 0 ? items.length - 1 : curr - 1;
        this.highlightedIndex.set(prev);
        this.scrollHighlightedIntoView();
        break;
      }
      case 'Enter': {
        event.preventDefault();
        const idx = this.highlightedIndex();
        if (idx >= 0 && idx < items.length) {
          this.selectOption(items[idx]);
        }
        break;
      }
      case 'Escape': {
        event.preventDefault();
        this.close(true);
        break;
      }
      case 'Tab': {
        this.close(false);
        break;
      }
    }
  }

  protected onDocumentPointerDown(event: Event): void {
    if (!this.isOpen()) return;
    const target = event.target as Node | null;
    if (target && !this.hostEl.nativeElement.contains(target)) {
      this.close(false);
    }
  }

  private updatePanelPosition(): void {
    const trigger = this.triggerBtn()?.nativeElement;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = 8;

    const desiredWidth = Math.min(Math.max(rect.width, 210), viewportWidth - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, viewportWidth - desiredWidth - margin));

    const spaceBelow = viewportHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < 210 && spaceAbove > spaceBelow;

    if (openUpward) {
      const listMaxHeight = Math.max(120, Math.min(240, spaceAbove - 58));
      this.panelStyles.set({
        left: `${left}px`,
        width: `${desiredWidth}px`,
        bottom: `${viewportHeight - rect.top + 4}px`,
        top: 'auto',
        '--gp-dropdown-max-h': `${listMaxHeight}px`,
      });
    } else {
      const listMaxHeight = Math.max(120, Math.min(240, spaceBelow - 58));
      this.panelStyles.set({
        left: `${left}px`,
        width: `${desiredWidth}px`,
        top: `${rect.bottom + 4}px`,
        bottom: 'auto',
        '--gp-dropdown-max-h': `${listMaxHeight}px`,
      });
    }
  }

  private attachViewportListeners(): void {
    this.detachViewportListeners();

    const onScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (target && this.optionsList()?.nativeElement?.contains(target)) {
        return;
      }
      this.updatePanelPosition();
    };
    const onResize = () => this.updatePanelPosition();

    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);

    this.scrollListenerCleanup = () => window.removeEventListener('scroll', onScroll, true);
    this.resizeListenerCleanup = () => window.removeEventListener('resize', onResize);
  }

  private detachViewportListeners(): void {
    this.scrollListenerCleanup?.();
    this.scrollListenerCleanup = null;
    this.resizeListenerCleanup?.();
    this.resizeListenerCleanup = null;
  }

  private scrollHighlightedIntoView(): void {
    const idx = this.highlightedIndex();
    const listEl = this.optionsList()?.nativeElement;
    if (!listEl || idx < 0) return;

    const itemEl = listEl.children.item(idx) as HTMLElement | null;
    itemEl?.scrollIntoView({ block: 'nearest' });
  }
}
