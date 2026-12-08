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
  unitPrice: number;
  mrp?: number | null;
  quantity: number;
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

  addToCart(product: CropProduct, tier: CropPriceTier, quantity = 1): void {
    const tierId = tier.id || `${tier.quantity}-${tier.unit}`;
    const items = [...this.cartItems()];
    const existingIndex = items.findIndex(
      (i) => i.productId === product.id && i.tierId === tierId,
    );

    if (existingIndex >= 0) {
      items[existingIndex] = {
        ...items[existingIndex],
        quantity: items[existingIndex].quantity + quantity,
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
        unitPrice: tier.price,
        mrp: tier.mrp ?? null,
        quantity,
      });
    }
    this.persistCart(items);
  }

  updateCartQuantity(productId: string, tierId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeFromCart(productId, tierId);
      return;
    }
    const items = this.cartItems().map((i) =>
      i.productId === productId && i.tierId === tierId ? { ...i, quantity } : i,
    );
    this.persistCart(items);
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
