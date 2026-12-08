import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import {
  CROP_CATEGORY_OPTIONS,
  CROP_UNIT_OPTIONS,
  CropCategory,
  CropPriceTier,
  CropProduct,
  CropUnit,
  getCategoryLabel,
  getUnitDisplayLabel,
  QUALITY_GRADE_OPTIONS,
  QualityGrade,
  resolveCropImageUrl,
  VillagerPortalService,
} from '../services/villager-portal.service';

interface TierDraft {
  id: string;
  label: string;
  quantity: string;
  unit: CropUnit;
  price: string;
  mrp: string;
}

@Component({
  selector: 'app-villager-products',
  imports: [CommonModule, RouterLink],
  templateUrl: './villager-products.html',
  styleUrl: './villager-products.scss',
})
export class VillagerProducts implements OnInit {
  private readonly portalService = inject(VillagerPortalService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  protected readonly categoryOptions = CROP_CATEGORY_OPTIONS;
  protected readonly unitOptions = CROP_UNIT_OPTIONS;
  protected readonly qualityGradeOptions = QUALITY_GRADE_OPTIONS;

  protected readonly products = signal<CropProduct[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly totalItems = signal<number>(0);
  protected readonly page = signal<number>(1);
  protected readonly totalPages = signal<number>(1);

  // Filters
  protected readonly searchQuery = signal<string>('');
  protected readonly selectedCategory = signal<string>('');
  protected readonly activeFilter = signal<string>('');

  // Form Modal
  protected readonly isFormModalOpen = signal<boolean>(false);
  protected readonly editingProduct = signal<CropProduct | null>(null);
  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly formError = signal<string | null>(null);

  // Form Fields
  protected readonly cropName = signal<string>('');
  protected readonly cropCategory = signal<CropCategory>('GRAINS');
  protected readonly variety = signal<string>('');
  protected readonly description = signal<string>('');
  protected readonly qualityGrade = signal<QualityGrade>('GRADE_A');
  protected readonly isOrganic = signal<boolean>(false);
  protected readonly harvestDate = signal<string>('');
  protected readonly shelfLifeDays = signal<string>('');
  protected readonly minOrderNote = signal<string>('');
  protected readonly stockQuantity = signal<string>('100');
  protected readonly stockUnit = signal<CropUnit>('KG');
  protected readonly isActive = signal<boolean>(true);
  protected readonly villagerIdForAdmin = signal<string>('');

  protected readonly priceTiers = signal<TierDraft[]>([
    {
      id: this.newDraftId(),
      label: '5 kg',
      quantity: '5',
      unit: 'KG',
      price: '10',
      mrp: '',
    },
    {
      id: this.newDraftId(),
      label: '10 kg',
      quantity: '10',
      unit: 'KG',
      price: '20',
      mrp: '',
    },
  ]);

  protected readonly existingImages = signal<string[]>([]);
  protected readonly newImageFiles = signal<File[]>([]);
  protected readonly newImagePreviews = signal<string[]>([]);

  // Quick Stock Modal
  protected readonly stockModalProduct = signal<CropProduct | null>(null);
  protected readonly quickStockQty = signal<string>('');
  protected readonly quickStockActive = signal<boolean>(true);
  protected readonly isUpdatingStock = signal<boolean>(false);

  protected readonly isAdminUser = computed(
    () => this.authService.currentUserRole().trim().toLowerCase() === 'admin',
  );

  protected readonly getCategoryLabel = getCategoryLabel;
  protected readonly getUnitDisplayLabel = getUnitDisplayLabel;
  protected readonly resolveCropImageUrl = resolveCropImageUrl;

  ngOnInit(): void {
    this.loadProducts();
  }

  private newDraftId(): string {
    return typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  loadProducts(page = this.page()): void {
    this.isLoading.set(true);
    this.portalService
      .getProducts({
        page,
        limit: 12,
        search: this.searchQuery(),
        cropCategory: this.selectedCategory(),
        isActive: this.activeFilter(),
      })
      .subscribe({
        next: (res: any) => {
          this.isLoading.set(false);
          if (res?.body?.success) {
            const payload = res.body.data;
            this.products.set(payload?.items || payload?.data || []);
            this.totalItems.set(payload?.pagination?.total || 0);
            this.page.set(payload?.pagination?.page || 1);
            this.totalPages.set(payload?.pagination?.totalPages ?? payload?.pagination?.total_pages ?? 1);
          } else {
            this.notification.error(res?.error?.message || 'Failed to load crop products');
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          this.notification.error(err?.error?.message || 'Unable to load crop products');
        },
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadProducts(1);
  }

  openCreateModal(): void {
    this.editingProduct.set(null);
    this.formError.set(null);
    this.cropName.set('');
    this.cropCategory.set('GRAINS');
    this.variety.set('');
    this.description.set('');
    this.qualityGrade.set('GRADE_A');
    this.isOrganic.set(false);
    this.harvestDate.set('');
    this.shelfLifeDays.set('');
    this.minOrderNote.set('');
    this.stockQuantity.set('100');
    this.stockUnit.set('KG');
    this.isActive.set(true);
    this.villagerIdForAdmin.set('');
    this.priceTiers.set([
      { id: this.newDraftId(), label: '5 kg', quantity: '5', unit: 'KG', price: '10', mrp: '' },
      { id: this.newDraftId(), label: '10 kg', quantity: '10', unit: 'KG', price: '20', mrp: '' },
    ]);
    this.existingImages.set([]);
    this.clearNewImagePreviews();
    this.isFormModalOpen.set(true);
  }

  openEditModal(product: CropProduct): void {
    this.editingProduct.set(product);
    this.formError.set(null);
    this.cropName.set(product.cropName || '');
    this.cropCategory.set(product.cropCategory || 'GRAINS');
    this.variety.set(product.variety || '');
    this.description.set(product.description || '');
    this.qualityGrade.set(product.qualityGrade || 'GRADE_A');
    this.isOrganic.set(Boolean(product.isOrganic));
    this.harvestDate.set(product.harvestDate || '');
    this.shelfLifeDays.set(product.shelfLifeDays ? String(product.shelfLifeDays) : '');
    this.minOrderNote.set(product.minOrderNote || '');
    this.stockQuantity.set(String(product.stockQuantity ?? 0));
    this.stockUnit.set(product.stockUnit || 'KG');
    this.isActive.set(Boolean(product.isActive));
    this.villagerIdForAdmin.set(product.villagerId || '');

    const tiers: TierDraft[] = (product.priceTiers || []).map((t: CropPriceTier) => ({
      id: t.id || this.newDraftId(),
      label: t.label || '',
      quantity: String(t.quantity),
      unit: t.unit || product.stockUnit || 'KG',
      price: String(t.price),
      mrp: t.mrp !== null && t.mrp !== undefined ? String(t.mrp) : '',
    }));
    this.priceTiers.set(
      tiers.length > 0
        ? tiers
        : [
            {
              id: this.newDraftId(),
              label: '',
              quantity: '1',
              unit: product.stockUnit || 'KG',
              price: String(product.basePricePerUnit || 10),
              mrp: '',
            },
          ],
    );
    this.existingImages.set([...(product.images || [])]);
    this.clearNewImagePreviews();
    this.isFormModalOpen.set(true);
  }

  closeFormModal(): void {
    if (this.isSubmitting()) return;
    this.clearNewImagePreviews();
    this.isFormModalOpen.set(false);
  }

  addTierRow(): void {
    const unit = this.stockUnit();
    this.priceTiers.update((rows) => [
      ...rows,
      {
        id: this.newDraftId(),
        label: '',
        quantity: '1',
        unit,
        price: '',
        mrp: '',
      },
    ]);
  }

  removeTierRow(index: number): void {
    if (this.priceTiers().length <= 1) return;
    this.priceTiers.update((rows) => rows.filter((_, i) => i !== index));
  }

  updateTierField(index: number, field: keyof TierDraft, value: string): void {
    this.priceTiers.update((rows) =>
      rows.map((row, i) => {
        if (i !== index) return row;
        const updated = { ...row, [field]: value } as TierDraft;
        if ((field === 'quantity' || field === 'unit') && (!row.label || row.label === `${row.quantity} ${getUnitDisplayLabel(row.unit)}`)) {
          const nextQty = field === 'quantity' ? value : row.quantity;
          const nextUnit = (field === 'unit' ? value : row.unit) as CropUnit;
          updated.label = nextQty ? `${nextQty} ${getUnitDisplayLabel(nextUnit)}` : '';
        }
        return updated;
      }),
    );
  }

  onImagesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const currentTotal = this.existingImages().length + this.newImageFiles().length;
    const remainingSlots = Math.max(0, 5 - currentTotal);
    const chosen = Array.from(input.files).slice(0, remainingSlots);

    if (chosen.length === 0) {
      this.notification.warning('Maximum 5 crop photos allowed per listing');
      return;
    }

    const previews = chosen.map((file) => URL.createObjectURL(file));
    this.newImageFiles.update((prev) => [...prev, ...chosen]);
    this.newImagePreviews.update((prev) => [...prev, ...previews]);
    input.value = '';
  }

  removeExistingImage(index: number): void {
    this.existingImages.update((imgs) => imgs.filter((_, i) => i !== index));
  }

  removeNewImage(index: number): void {
    const previews = this.newImagePreviews();
    if (previews[index]) URL.revokeObjectURL(previews[index]);
    this.newImagePreviews.update((prev) => prev.filter((_, i) => i !== index));
    this.newImageFiles.update((prev) => prev.filter((_, i) => i !== index));
  }

  private clearNewImagePreviews(): void {
    this.newImagePreviews().forEach((url) => URL.revokeObjectURL(url));
    this.newImagePreviews.set([]);
    this.newImageFiles.set([]);
  }

  onSubmitProduct(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    const name = this.cropName().trim();
    if (!name) {
      this.formError.set('Crop name is required');
      return;
    }

    const qty = Number(this.stockQuantity());
    if (!Number.isFinite(qty) || qty < 0) {
      this.formError.set('Please enter a valid stock quantity (0 or more)');
      return;
    }

    if (this.isAdminUser() && !this.editingProduct() && !this.villagerIdForAdmin().trim()) {
      this.formError.set('Villager ID is required when Admin adds a crop');
      return;
    }

    const parsedTiers: CropPriceTier[] = [];
    for (let i = 0; i < this.priceTiers().length; i++) {
      const row = this.priceTiers()[i];
      const q = Number(row.quantity);
      const p = Number(row.price);
      const m = row.mrp.trim() ? Number(row.mrp) : null;
      if (!Number.isFinite(q) || q <= 0) {
        this.formError.set(`Pack quantity must be greater than 0 in row ${i + 1}`);
        return;
      }
      if (!Number.isFinite(p) || p <= 0) {
        this.formError.set(`Selling price must be greater than 0 in row ${i + 1}`);
        return;
      }
      if (m !== null && (!Number.isFinite(m) || m < p)) {
        this.formError.set(`MRP must be >= selling price in row ${i + 1}`);
        return;
      }
      parsedTiers.push({
        id: row.id,
        label: row.label.trim() || `${q} ${getUnitDisplayLabel(row.unit)}`,
        quantity: q,
        unit: row.unit,
        price: p,
        mrp: m,
      });
    }

    const formData = new FormData();
    formData.append('cropName', name);
    formData.append('cropCategory', this.cropCategory());
    formData.append('variety', this.variety().trim());
    formData.append('description', this.description().trim());
    formData.append('qualityGrade', this.qualityGrade());
    formData.append('isOrganic', String(this.isOrganic()));
    if (this.harvestDate()) formData.append('harvestDate', this.harvestDate());
    if (this.shelfLifeDays().trim()) formData.append('shelfLifeDays', this.shelfLifeDays().trim());
    if (this.minOrderNote().trim()) formData.append('minOrderNote', this.minOrderNote().trim());
    formData.append('stockQuantity', String(qty));
    formData.append('stockUnit', this.stockUnit());
    formData.append('isActive', String(this.isActive()));
    formData.append('priceTiers', JSON.stringify(parsedTiers));
    if (this.isAdminUser() && this.villagerIdForAdmin().trim()) {
      formData.append('villagerId', this.villagerIdForAdmin().trim());
    }

    if (this.editingProduct()) {
      formData.append('existingImages', JSON.stringify(this.existingImages()));
    }
    for (const file of this.newImageFiles()) {
      formData.append('images', file);
    }

    this.isSubmitting.set(true);
    const editing = this.editingProduct();
    const request$ = editing
      ? this.portalService.updateProduct(editing.id, formData)
      : this.portalService.createProduct(formData);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        if (res?.body?.success) {
          this.notification.success(
            res.body.message || (editing ? 'Crop updated successfully' : 'Crop added successfully'),
          );
          this.closeFormModal();
          this.loadProducts();
        } else {
          this.formError.set(res?.error?.message || res?.body?.message || 'Unable to save crop');
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.formError.set(err?.error?.message || 'Server error while saving crop');
      },
    });
  }

  openQuickStockModal(product: CropProduct): void {
    this.stockModalProduct.set(product);
    this.quickStockQty.set(String(product.stockQuantity ?? 0));
    this.quickStockActive.set(Boolean(product.isActive));
  }

  saveQuickStock(event: Event): void {
    event.preventDefault();
    const product = this.stockModalProduct();
    if (!product) return;

    const qty = Number(this.quickStockQty());
    if (!Number.isFinite(qty) || qty < 0) {
      this.notification.error('Please enter a valid non-negative stock quantity');
      return;
    }

    this.isUpdatingStock.set(true);
    this.portalService
      .updateStock(product.id, { stockQuantity: qty, isActive: this.quickStockActive() })
      .subscribe({
        next: (res: any) => {
          this.isUpdatingStock.set(false);
          if (res?.body?.success) {
            this.notification.success('Stock updated');
            this.stockModalProduct.set(null);
            this.loadProducts();
          } else {
            this.notification.error(res?.error?.message || 'Failed to update stock');
          }
        },
        error: (err) => {
          this.isUpdatingStock.set(false);
          this.notification.error(err?.error?.message || 'Unable to update stock');
        },
      });
  }

  async confirmDelete(product: CropProduct): Promise<void> {
    const result = await Swal.fire({
      title: `Remove ${product.cropName}?`,
      text: 'This crop will be removed from Kisan Bazaar e-commerce listings.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, Remove',
    });
    if (!result.isConfirmed) return;

    this.portalService.deleteProduct(product.id).subscribe({
      next: (res: any) => {
        if (res?.body?.success) {
          this.notification.success('Crop listing removed');
          this.loadProducts();
        } else {
          this.notification.error(res?.error?.message || 'Failed to remove crop');
        }
      },
      error: (err) => {
        this.notification.error(err?.error?.message || 'Unable to remove crop');
      },
    });
  }
}
