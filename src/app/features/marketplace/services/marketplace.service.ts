import { HttpParams } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_CONSTANT } from '../../shared/constant/api.constant';
import { HttpService } from '../../shared/services/http.services.ts/http.services';
import {
  CropOrder,
  CropPriceTier,
  CropProduct,
  CropUnit,
  ShippingAddress,
} from '../../villager/services/villager-portal.service';

export interface CartItem {
  productId: string;
  cropName: string;
  variety?: string | null;
  image?: string | null;
  villagerId: string;
  villagerName: string;
  villageName?: string | null;
  tierId: string;
  tierLabel: string;
  packQuantity: number;
  packUnit: CropUnit;
  stockQuantity?: number;
  stockUnit?: CropUnit;
  unitPrice: number;
  mrp?: number | null;
  quantity: number;
}

const UNIT_FAMILY_FACTORS: Record<CropUnit, { family: string; factorToBase: number }> = {
  G: { family: 'WEIGHT', factorToBase: 0.001 },
  KG: { family: 'WEIGHT', factorToBase: 1 },
  QUINTAL: { family: 'WEIGHT', factorToBase: 100 },
  TON: { family: 'WEIGHT', factorToBase: 1000 },
  ML: { family: 'VOLUME', factorToBase: 0.001 },
  LITER: { family: 'VOLUME', factorToBase: 1 },
  PIECE: { family: 'COUNT', factorToBase: 1 },
  DOZEN: { family: 'COUNT', factorToBase: 12 },
  BUNCH: { family: 'BUNCH', factorToBase: 1 },
};

export function convertCropUnit(quantity: number, fromUnit: CropUnit, toUnit: CropUnit): number | null {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty < 0) return null;
  const fromMeta = UNIT_FAMILY_FACTORS[fromUnit];
  const toMeta = UNIT_FAMILY_FACTORS[toUnit];
  if (!fromMeta || !toMeta || fromMeta.family !== toMeta.family) return null;
  return Number(((qty * fromMeta.factorToBase) / toMeta.factorToBase).toFixed(4));
}

export interface SavedCustomerAddress extends ShippingAddress {
  id: string;
  label?: string;
  isDefault?: boolean;
}

export interface CustomerProfile {
  id: string;
  phoneNumber: string;
  fullName?: string | null;
  email?: string | null;
  addresses: SavedCustomerAddress[];
}

const CART_STORAGE_KEY = 'gram-bazaar-cart';
const CUSTOMER_TOKEN_KEY = 'gram-bazaar-customer-token';
const CUSTOMER_PROFILE_KEY = 'gram-bazaar-customer-profile';

@Injectable({
  providedIn: 'root',
})
export class MarketplaceService {
  private readonly http = inject(HttpService);

  readonly cartItems = signal<CartItem[]>(this.readStoredCart());
  readonly customerToken = signal<string | null>(this.readStoredToken());
  readonly customerProfile = signal<CustomerProfile | null>(this.readStoredCustomer());

  readonly isCustomerLoggedIn = computed(
    () => Boolean(this.customerToken() && this.customerProfile()),
  );

  readonly cartCount = computed(() =>
    this.cartItems().reduce((sum, item) => sum + item.quantity, 0),
  );

  readonly cartSubtotal = computed(() =>
    Number(
      this.cartItems()
        .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
        .toFixed(2),
    ),
  );

  private readStoredCart(): CartItem[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private persistCart(items: CartItem[]): void {
    this.cartItems.set(items);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    }
  }

  private readStoredToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(CUSTOMER_TOKEN_KEY);
  }

  private readStoredCustomer(): CustomerProfile | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setCustomerSession(token: string, customer: CustomerProfile): void {
    this.customerToken.set(token);
    this.customerProfile.set(customer);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
      localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(customer));
    }
  }

  updateStoredCustomer(customer: CustomerProfile): void {
    this.customerProfile.set(customer);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(customer));
    }
  }

  logoutCustomer(): void {
    this.customerToken.set(null);
    this.customerProfile.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(CUSTOMER_TOKEN_KEY);
      localStorage.removeItem(CUSTOMER_PROFILE_KEY);
    }
  }

  getCartUsedStock(productId: string, targetUnit: CropUnit, excludeTierId?: string): number {
    let total = 0;
    for (const item of this.cartItems()) {
      if (item.productId !== productId) continue;
      if (excludeTierId && item.tierId === excludeTierId) continue;
      const converted = convertCropUnit(item.packQuantity * item.quantity, item.packUnit, targetUnit);
      if (converted !== null) {
        total += converted;
      }
    }
    return Number(total.toFixed(4));
  }

  getRemainingStockForProduct(product: CropProduct): number {
    const totalStock = Number(product.stockQuantity || 0);
    if (totalStock <= 0) return 0;
    const used = this.getCartUsedStock(product.id, product.stockUnit);
    return Math.max(0, Number((totalStock - used).toFixed(4)));
  }

  isTierWithinTotalStock(product: CropProduct, tier: CropPriceTier): boolean {
    const totalStock = Number(product.stockQuantity || 0);
    if (totalStock <= 0) return false;
    const perPack = convertCropUnit(tier.quantity, tier.unit, product.stockUnit);
    if (perPack === null || perPack <= 0) return false;
    return perPack <= totalStock + 1e-6;
  }

  getMaxAddablePacks(product: CropProduct, tier: CropPriceTier): number {
    const remaining = this.getRemainingStockForProduct(product);
    if (remaining <= 0) return 0;
    const perPack = convertCropUnit(tier.quantity, tier.unit, product.stockUnit);
    if (perPack === null || perPack <= 0) return 0;
    return Math.max(0, Math.floor((remaining + 1e-6) / perPack));
  }

  getMaxQuantityForCartItem(item: CartItem): number | null {
    if (item.stockQuantity === undefined || !item.stockUnit) return null;
    const totalStock = Number(item.stockQuantity);
    if (!Number.isFinite(totalStock) || totalStock <= 0) return 0;
    const usedByOtherTiers = this.getCartUsedStock(item.productId, item.stockUnit, item.tierId);
    const remaining = Math.max(0, Number((totalStock - usedByOtherTiers).toFixed(4)));
    const perPack = convertCropUnit(item.packQuantity, item.packUnit, item.stockUnit);
    if (perPack === null || perPack <= 0) return null;
    return Math.max(0, Math.floor((remaining + 1e-6) / perPack));
  }

  addToCart(
    product: CropProduct,
    tier: CropPriceTier,
    quantity = 1,
  ): { added: number; capped: boolean; maxAllowed: number } {
    const tierId = tier.id || `${tier.quantity}-${tier.unit}`;
    const maxAddable = this.getMaxAddablePacks(product, tier);
    if (maxAddable <= 0) {
      return { added: 0, capped: true, maxAllowed: 0 };
    }

    const actualAdd = Math.min(quantity, maxAddable);
    const capped = actualAdd < quantity;
    const items = [...this.cartItems()];
    const existingIndex = items.findIndex(
      (i) => i.productId === product.id && i.tierId === tierId,
    );

    if (existingIndex >= 0) {
      items[existingIndex] = {
        ...items[existingIndex],
        stockQuantity: Number(product.stockQuantity),
        stockUnit: product.stockUnit,
        quantity: items[existingIndex].quantity + actualAdd,
      };
    } else {
      items.push({
        productId: product.id,
        cropName: product.cropName,
        variety: product.variety,
        image: product.images?.[0] || null,
        villagerId: product.villagerId,
        villagerName: product.villager?.fullName || 'Village Farmer',
        villageName: product.village?.name || null,
        tierId,
        tierLabel: tier.label,
        packQuantity: tier.quantity,
        packUnit: tier.unit,
        stockQuantity: Number(product.stockQuantity),
        stockUnit: product.stockUnit,
        unitPrice: tier.price,
        mrp: tier.mrp ?? null,
        quantity: actualAdd,
      });
    }
    this.persistCart(items);
    return { added: actualAdd, capped, maxAllowed: maxAddable };
  }

  updateCartQuantity(
    productId: string,
    tierId: string,
    quantity: number,
  ): { updated: number; capped: boolean } {
    if (quantity <= 0) {
      this.removeFromCart(productId, tierId);
      return { updated: 0, capped: false };
    }
    const target = this.cartItems().find((i) => i.productId === productId && i.tierId === tierId);
    if (!target) return { updated: 0, capped: false };

    const maxQty = this.getMaxQuantityForCartItem(target);
    const nextQty = maxQty !== null ? Math.min(quantity, maxQty) : quantity;
    const capped = maxQty !== null && nextQty < quantity;

    if (nextQty <= 0) {
      this.removeFromCart(productId, tierId);
      return { updated: 0, capped: true };
    }

    const items = this.cartItems().map((i) =>
      i.productId === productId && i.tierId === tierId ? { ...i, quantity: nextQty } : i,
    );
    this.persistCart(items);
    return { updated: nextQty, capped };
  }

  reconcileCartWithProducts(products: CropProduct[], isFullCatalog = false): boolean {
    if (this.cartItems().length === 0) return false;
    if (!isFullCatalog && products.length === 0) return false;
    const productMap = new Map(products.map((p) => [p.id, p]));
    let changed = false;
    const nextItems: CartItem[] = [];
    const usedByProduct = new Map<string, number>();

    for (const item of this.cartItems()) {
      const prod = productMap.get(item.productId);
      if (!prod) {
        if (isFullCatalog) {
          changed = true;
          continue;
        }
        nextItems.push(item);
        continue;
      }

      const totalStock = Number(prod.stockQuantity || 0);
      const alreadyUsed = usedByProduct.get(prod.id) || 0;
      const remaining = Math.max(0, Number((totalStock - alreadyUsed).toFixed(4)));
      const perPack = convertCropUnit(item.packQuantity, item.packUnit, prod.stockUnit);

      if (totalStock <= 0 || perPack === null || perPack <= 0) {
        changed = true;
        continue;
      }

      const maxPacks = Math.max(0, Math.floor((remaining + 1e-6) / perPack));
      if (maxPacks <= 0) {
        changed = true;
        continue;
      }

      const clampedQty = Math.min(item.quantity, maxPacks);
      if (
        clampedQty !== item.quantity ||
        item.stockQuantity !== totalStock ||
        item.stockUnit !== prod.stockUnit
      ) {
        changed = true;
      }

      usedByProduct.set(prod.id, Number((alreadyUsed + clampedQty * perPack).toFixed(4)));
      nextItems.push({
        ...item,
        stockQuantity: totalStock,
        stockUnit: prod.stockUnit,
        quantity: clampedQty,
      });
    }

    if (changed) {
      this.persistCart(nextItems);
    }
    return changed;
  }

  removeFromCart(productId: string, tierId: string): void {
    const items = this.cartItems().filter(
      (i) => !(i.productId === productId && i.tierId === tierId),
    );
    this.persistCart(items);
  }

  clearCart(): void {
    this.persistCart([]);
  }

  /* ------------------------------ Public Store APIs ------------------------------ */

  getFilters(): Observable<any> {
    return this.http.get(API_CONSTANT.ecommerceFilters);
  }

  getProducts(filters: {
    page?: number;
    limit?: number;
    search?: string;
    cropCategory?: string;
    isOrganic?: boolean;
    villageId?: string;
    districtId?: string;
    sort?: string;
  } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.page) params = params.set('page', String(filters.page));
    if (filters.limit) params = params.set('limit', String(filters.limit));
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.cropCategory) params = params.set('cropCategory', filters.cropCategory);
    if (filters.isOrganic) params = params.set('isOrganic', 'true');
    if (filters.villageId) params = params.set('villageId', filters.villageId);
    if (filters.districtId) params = params.set('districtId', filters.districtId);
    if (filters.sort) params = params.set('sort', filters.sort);
    return this.http.get(API_CONSTANT.ecommerceProducts, { params });
  }

  getProductById(id: string): Observable<any> {
    return this.http.get(`${API_CONSTANT.ecommerceProducts}/${id}`);
  }

  /* ------------------------------ OTP Auth & Profile ------------------------------ */

  sendOtp(phoneNumber: string): Observable<any> {
    return this.http.post(API_CONSTANT.ecommerceSendOtp, { phoneNumber });
  }

  verifyOtp(phoneNumber: string, otp: string, fullName?: string): Observable<any> {
    return this.http
      .post(API_CONSTANT.ecommerceVerifyOtp, { phoneNumber, otp, fullName })
      .pipe(
        tap((res: any) => {
          if (res?.body?.success && res?.body?.data?.token) {
            this.setCustomerSession(res.body.data.token, res.body.data.customer);
          }
        }),
      );
  }

  getCustomerProfile(): Observable<any> {
    return this.http.get(API_CONSTANT.ecommerceCustomerProfile).pipe(
      tap((res: any) => {
        if (res?.body?.success && res?.body?.data) {
          this.updateStoredCustomer(res.body.data);
        }
      }),
    );
  }

  addAddress(address: ShippingAddress & { label?: string; isDefault?: boolean }): Observable<any> {
    return this.http.post(API_CONSTANT.ecommerceCustomerAddress, address).pipe(
      tap((res: any) => {
        if (res?.body?.success && res?.body?.data?.customer) {
          this.updateStoredCustomer(res.body.data.customer);
        }
      }),
    );
  }

  deleteAddress(addressId: string): Observable<any> {
    return this.http.delete(`${API_CONSTANT.ecommerceCustomerAddress}/${addressId}`).pipe(
      tap((res: any) => {
        if (res?.body?.success && res?.body?.data) {
          this.updateStoredCustomer(res.body.data);
        }
      }),
    );
  }

  /* ------------------------------ Checkout & Orders ------------------------------ */

  checkout(payload: {
    items: Array<{ productId: string; tierId: string; quantity: number }>;
    paymentMethod: 'UPI' | 'CARD' | 'NET_BANKING' | 'COD';
    addressId?: string;
    shippingAddress?: ShippingAddress;
  }): Observable<any> {
    return this.http.post(API_CONSTANT.ecommerceCheckout, payload);
  }

  confirmPayment(payload: {
    checkoutGroupId: string;
    action: 'SUCCESS' | 'FAILED';
  }): Observable<any> {
    return this.http.post(API_CONSTANT.ecommerceConfirmPayment, payload);
  }

  getMyOrders(page = 1, limit = 20): Observable<any> {
    const params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    return this.http.get(API_CONSTANT.ecommerceOrders, { params });
  }

  cancelOrder(orderId: string, reason?: string): Observable<any> {
    return this.http.patch(`${API_CONSTANT.ecommerceOrders}/${orderId}/cancel`, { reason });
  }
}

export type { CropOrder };
