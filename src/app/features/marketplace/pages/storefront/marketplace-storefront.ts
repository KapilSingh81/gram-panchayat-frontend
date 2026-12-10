import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../../shared/services/notification-service/notificaiton';
import {
  CROP_CATEGORY_OPTIONS,
  CropOrder,
  CropPriceTier,
  CropProduct,
  getCategoryLabel,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
  getUnitDisplayLabel,
  resolveCropImageUrl,
  ShippingAddress,
} from '../../../villager/services/villager-portal.service';
import { CartItem, MarketplaceService, SavedCustomerAddress } from '../../services/marketplace.service';
import { generateQrSvg } from '../../utils/qr-code.util';

type CheckoutStep = 'OTP' | 'ADDRESS' | 'PAYMENT' | 'GATEWAY' | 'SUCCESS';
type PaymentMethod = 'UPI' | 'CARD' | 'NET_BANKING' | 'COD';

@Component({
  selector: 'app-marketplace-storefront',
  imports: [CommonModule, RouterLink],
  templateUrl: './marketplace-storefront.html',
  styleUrl: './marketplace-storefront.scss',
})
export class MarketplaceStorefront implements OnInit {
  protected readonly marketService = inject(MarketplaceService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  protected readonly categoryOptions = CROP_CATEGORY_OPTIONS;
  protected readonly getCategoryLabel = getCategoryLabel;
  protected readonly getUnitDisplayLabel = getUnitDisplayLabel;
  protected readonly getOrderStatusLabel = getOrderStatusLabel;
  protected readonly getOrderStatusBadgeClass = getOrderStatusBadgeClass;
  protected readonly resolveCropImageUrl = resolveCropImageUrl;

  // Panchayat portal back-link awareness
  protected readonly isPanchayatUserLoggedIn = computed(() => Boolean(this.authService.currentUser()));
  protected readonly portalBackLink = computed(() =>
    this.isPanchayatUserLoggedIn() ? '/user' : '/login',
  );

  // Storefront Catalog State
  protected readonly products = signal<CropProduct[]>([]);
  protected readonly villagesFilterList = signal<Array<{ id: string; name: string }>>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly searchQuery = signal<string>('');
  protected readonly selectedCategory = signal<string>('');
  protected readonly organicOnly = signal<boolean>(false);
  protected readonly selectedVillageId = signal<string>('');
  protected readonly sortBy = signal<string>('');
  protected readonly page = signal<number>(1);
  protected readonly totalPages = signal<number>(1);

  // Selected Tier per product card (productId -> tierId)
  protected readonly selectedTierByProduct = signal<Record<string, string>>({});

  // Product Detail Modal
  protected readonly detailProduct = signal<CropProduct | null>(null);
  protected readonly detailQty = signal<number>(1);

  // Cart Drawer
  protected readonly isCartOpen = signal<boolean>(false);
  protected readonly cartItems = this.marketService.cartItems;
  protected readonly cartCount = this.marketService.cartCount;
  protected readonly cartSubtotal = this.marketService.cartSubtotal;

  // Customer OTP Session
  protected readonly isCustomerLoggedIn = this.marketService.isCustomerLoggedIn;
  protected readonly customerProfile = this.marketService.customerProfile;

  // Standalone OTP Modal (when clicking Sign In in header)
  protected readonly isAuthModalOpen = signal<boolean>(false);

  // OTP Form State (shared cleanly with Auth Modal & Checkout Step 1)
  protected readonly otpPhone = signal<string>('');
  protected readonly otpCode = signal<string>('');
  protected readonly otpCustomerName = signal<string>('');
  protected readonly otpSent = signal<boolean>(false);
  protected readonly devOtpHint = signal<string | null>(null);
  protected readonly otpBusy = signal<boolean>(false);
  protected readonly otpError = signal<string | null>(null);

  // Multi-Step Checkout Modal
  protected readonly isCheckoutOpen = signal<boolean>(false);
  protected readonly checkoutStep = signal<CheckoutStep>('OTP');
  protected readonly selectedAddressId = signal<string>('');
  protected readonly showNewAddressForm = signal<boolean>(false);
  protected readonly addressBusy = signal<boolean>(false);
  protected readonly addressError = signal<string | null>(null);

  // New Address Form
  protected readonly addrFullName = signal<string>('');
  protected readonly addrPhone = signal<string>('');
  protected readonly addrLine1 = signal<string>('');
  protected readonly addrLine2 = signal<string>('');
  protected readonly addrLandmark = signal<string>('');
  protected readonly addrCity = signal<string>('');
  protected readonly addrDistrict = signal<string>('');
  protected readonly addrState = signal<string>('');
  protected readonly addrPincode = signal<string>('');

  // Payment & Gateway State
  protected readonly paymentMethod = signal<PaymentMethod>('UPI');
  protected readonly upiId = signal<string>('farmer@upi');
  protected readonly merchantUpiId = 'kisanpay@upi';
  protected readonly cardNumber = signal<string>('');
  protected readonly cardExpiry = signal<string>('');
  protected readonly cardCvv = signal<string>('');
  protected readonly selectedBank = signal<string>('State Bank of India');
  protected readonly checkoutBusy = signal<boolean>(false);
  protected readonly checkoutError = signal<string | null>(null);

  protected readonly initiatedCheckoutGroupId = signal<string>('');
  protected readonly initiatedPayable = signal<number>(0);
  protected readonly placedOrders = signal<CropOrder[]>([]);
  protected readonly confirmedPaymentRef = signal<string | null>(null);

  protected readonly upiQrPayload = computed(() => {
    const amount = Number(this.initiatedPayable() || 0).toFixed(2);
    const ref = encodeURIComponent(this.initiatedCheckoutGroupId() || 'KISANPAY');
    return `upi://pay?pa=${this.merchantUpiId}&pn=KisanPay%20Gram%20Panchayat&am=${amount}&cu=INR&tr=${ref}`;
  });

  protected readonly upiQrSvg = computed(() => {
    try {
      return generateQrSvg(this.upiQrPayload());
    } catch {
      return null;
    }
  });

  // My Orders Modal
  protected readonly isMyOrdersOpen = signal<boolean>(false);
  protected readonly myOrders = signal<CropOrder[]>([]);
  protected readonly myOrdersLoading = signal<boolean>(false);

  protected readonly estimatedDeliveryFee = computed(() => {
    if (this.cartItems().length === 0) return 0;
    const farmerTotals = new Map<string, number>();
    for (const item of this.cartItems()) {
      farmerTotals.set(
        item.villagerId,
        (farmerTotals.get(item.villagerId) || 0) + item.unitPrice * item.quantity,
      );
    }
    let fee = 0;
    for (const total of farmerTotals.values()) {
      if (total < 499) fee += 40;
    }
    return fee;
  });

  protected readonly estimatedGrandTotal = computed(() =>
    Number((this.cartSubtotal() + this.estimatedDeliveryFee()).toFixed(2)),
  );

  ngOnInit(): void {
    this.loadFilters();
    this.loadProducts();
    if (this.isCustomerLoggedIn()) {
      this.marketService.getCustomerProfile().subscribe({ error: () => {} });
    }
  }

  loadFilters(): void {
    this.marketService.getFilters().subscribe({
      next: (res: any) => {
        if (res?.body?.success) {
          this.villagesFilterList.set(res.body.data?.villages || []);
        }
      },
      error: () => {},
    });
  }

  loadProducts(page = this.page()): void {
    this.isLoading.set(true);
    this.marketService
      .getProducts({
        page,
        limit: 18,
        search: this.searchQuery(),
        cropCategory: this.selectedCategory(),
        isOrganic: this.organicOnly(),
        villageId: this.selectedVillageId(),
        sort: this.sortBy(),
      })
      .subscribe({
        next: (res: any) => {
          this.isLoading.set(false);
          if (res?.body?.success) {
            const payload = res.body.data;
            const list: CropProduct[] = payload?.items || payload?.data || [];
            this.products.set(list);
            this.page.set(payload?.pagination?.page || 1);
            const loadedTotalPages =
              payload?.pagination?.totalPages ?? payload?.pagination?.total_pages ?? 1;
            this.totalPages.set(loadedTotalPages);

            const isFullUnfilteredCatalog =
              !this.searchQuery().trim() &&
              !this.selectedCategory() &&
              !this.organicOnly() &&
              !this.selectedVillageId() &&
              (payload?.pagination?.page || 1) === 1 &&
              loadedTotalPages <= 1;

            if (this.marketService.reconcileCartWithProducts(list, isFullUnfilteredCatalog)) {
              this.notification.info('Cart quantities updated to match latest available farmer stock');
            }

            // Default each product to its first available price tier within stock
            const nextMap = { ...this.selectedTierByProduct() };
            for (const prod of list) {
              if (!nextMap[prod.id] && prod.priceTiers?.length > 0) {
                const firstFitIdx = prod.priceTiers.findIndex((t) =>
                  this.marketService.isTierWithinTotalStock(prod, t),
                );
                const chosenIdx = firstFitIdx >= 0 ? firstFitIdx : 0;
                nextMap[prod.id] = prod.priceTiers[chosenIdx].id || String(chosenIdx);
              }
            }
            this.selectedTierByProduct.set(nextMap);
          } else {
            this.notification.error(res?.error?.message || 'Failed to load marketplace crops');
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          this.notification.error(err?.error?.message || 'Unable to load marketplace');
        },
      });
  }

  onFilterUpdate(): void {
    this.page.set(1);
    this.loadProducts(1);
  }

  selectCategory(cat: string): void {
    this.selectedCategory.set(cat);
    this.onFilterUpdate();
  }

  getActiveTier(product: CropProduct): CropPriceTier | null {
    const tiers = product.priceTiers || [];
    if (tiers.length === 0) return null;
    const selectedId = this.selectedTierByProduct()[product.id];
    const selected = tiers.find((t, idx) => (t.id || String(idx)) === selectedId);
    if (selected && this.marketService.isTierWithinTotalStock(product, selected)) {
      return selected;
    }
    return tiers.find((t) => this.marketService.isTierWithinTotalStock(product, t)) || selected || tiers[0];
  }

  selectTier(product: CropProduct, tier: CropPriceTier, idx: number): void {
    if (!this.marketService.isTierWithinTotalStock(product, tier)) {
      this.notification.warning(
        `Only ${product.stockQuantity} ${getUnitDisplayLabel(product.stockUnit)} available in stock`,
      );
      return;
    }
    const key = tier.id || String(idx);
    this.selectedTierByProduct.update((prev) => ({ ...prev, [product.id]: key }));
    if (this.detailProduct()?.id === product.id) {
      const maxPacks = this.marketService.getMaxAddablePacks(product, tier);
      this.detailQty.set(Math.max(1, Math.min(this.detailQty(), maxPacks || 1)));
    }
  }

  isTierWithinStock(product: CropProduct, tier: CropPriceTier): boolean {
    return this.marketService.isTierWithinTotalStock(product, tier);
  }

  getRemainingStock(product: CropProduct): number {
    return this.marketService.getRemainingStockForProduct(product);
  }

  getMaxAddablePacks(product: CropProduct, tier: CropPriceTier | null): number {
    if (!tier) return 0;
    return this.marketService.getMaxAddablePacks(product, tier);
  }

  getMaxCartQty(item: CartItem): number | null {
    return this.marketService.getMaxQuantityForCartItem(item);
  }

  updateCartItemQty(item: CartItem, nextQty: number): void {
    const result = this.marketService.updateCartQuantity(item.productId, item.tierId, nextQty);
    if (result.capped) {
      const stockInfo =
        item.stockQuantity !== undefined && item.stockUnit
          ? `${item.stockQuantity} ${getUnitDisplayLabel(item.stockUnit)}`
          : 'available stock';
      this.notification.warning(`Maximum ${stockInfo} available for ${item.cropName}`);
    }
  }

  onAddToCart(product: CropProduct, qty = 1): boolean {
    const tier = this.getActiveTier(product);
    if (!tier) {
      this.notification.warning('No pack pricing available for this crop');
      return false;
    }
    if (Number(product.stockQuantity || 0) <= 0) {
      this.notification.warning(`${product.cropName} is currently out of stock`);
      return false;
    }
    if (!this.marketService.isTierWithinTotalStock(product, tier)) {
      this.notification.warning(
        `Only ${product.stockQuantity} ${getUnitDisplayLabel(product.stockUnit)} left in stock`,
      );
      return false;
    }

    const res = this.marketService.addToCart(product, tier, qty);
    if (res.added <= 0) {
      this.notification.warning(
        `You already added the maximum available stock (${product.stockQuantity} ${getUnitDisplayLabel(product.stockUnit)}) of ${product.cropName}`,
      );
      return false;
    }
    if (res.capped) {
      this.notification.warning(
        `Added ${res.added} × ${tier.label} (remaining stock limit reached: ${product.stockQuantity} ${getUnitDisplayLabel(product.stockUnit)})`,
      );
      return true;
    }
    this.notification.success(`Added ${product.cropName} (${tier.label}) to cart`);
    return true;
  }

  onBuyNow(product: CropProduct, qty = 1): void {
    const added = this.onAddToCart(product, qty);
    const hasInCart = this.cartItems().some((i) => i.productId === product.id);
    if (!added && !hasInCart) return;
    this.detailProduct.set(null);
    this.openCheckout();
  }

  openProductDetail(product: CropProduct): void {
    this.detailProduct.set(product);
    this.detailQty.set(1);
  }

  /* ------------------------------ OTP Auth ------------------------------ */

  openStandaloneOtpModal(): void {
    this.resetOtpState();
    this.isAuthModalOpen.set(true);
  }

  private resetOtpState(): void {
    this.otpPhone.set('');
    this.otpCode.set('');
    this.otpCustomerName.set('');
    this.otpSent.set(false);
    this.devOtpHint.set(null);
    this.otpError.set(null);
  }

  requestOtp(event: Event): void {
    event.preventDefault();
    this.otpError.set(null);
    const phone = this.otpPhone().trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      this.otpError.set('Please enter a valid 10-digit Indian mobile number');
      return;
    }

    this.otpBusy.set(true);
    this.marketService.sendOtp(phone).subscribe({
      next: (res: any) => {
        this.otpBusy.set(false);
        if (res?.body?.success) {
          this.otpSent.set(true);
          this.devOtpHint.set(res.body.data?.devOtp || null);
          this.notification.success('OTP sent to your mobile number');
        } else {
          this.otpError.set(res?.error?.message || res?.body?.message || 'Failed to send OTP');
        }
      },
      error: (err) => {
        this.otpBusy.set(false);
        this.otpError.set(err?.error?.message || 'Unable to send OTP');
      },
    });
  }

  submitOtpVerification(event: Event, advanceCheckout: boolean): void {
    event.preventDefault();
    this.otpError.set(null);
    const phone = this.otpPhone().trim();
    const otp = this.otpCode().trim();
    if (!/^\d{6}$/.test(otp)) {
      this.otpError.set('Please enter the 6-digit OTP');
      return;
    }

    this.otpBusy.set(true);
    this.marketService.verifyOtp(phone, otp, this.otpCustomerName().trim() || undefined).subscribe({
      next: (res: any) => {
        this.otpBusy.set(false);
        if (res?.body?.success) {
          this.notification.success('Phone number verified!');
          this.isAuthModalOpen.set(false);
          if (advanceCheckout) {
            this.prepareAddressStep();
            this.checkoutStep.set('ADDRESS');
          }
        } else {
          this.otpError.set(res?.error?.message || res?.body?.message || 'Invalid OTP');
        }
      },
      error: (err) => {
        this.otpBusy.set(false);
        this.otpError.set(err?.error?.message || 'OTP verification failed');
      },
    });
  }

  logoutCustomer(): void {
    this.marketService.logoutCustomer();
    this.notification.info('Signed out from Kisan Bazaar');
  }

  /* ------------------------------ Checkout Flow ------------------------------ */

  openCheckout(): void {
    if (this.cartItems().length === 0) {
      this.notification.warning('Your cart is empty');
      return;
    }
    this.isCartOpen.set(false);
    this.checkoutError.set(null);
    this.addressError.set(null);
    this.isCheckoutOpen.set(true);

    if (this.isCustomerLoggedIn()) {
      this.prepareAddressStep();
      this.checkoutStep.set('ADDRESS');
    } else {
      this.resetOtpState();
      this.checkoutStep.set('OTP');
    }
  }

  private prepareAddressStep(): void {
    const profile = this.customerProfile();
    const addresses = profile?.addresses || [];
    if (addresses.length > 0) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      this.selectedAddressId.set(def.id);
      this.showNewAddressForm.set(false);
    } else {
      this.selectedAddressId.set('');
      this.showNewAddressForm.set(true);
      this.addrFullName.set(profile?.fullName || '');
      this.addrPhone.set(profile?.phoneNumber || '');
    }
  }

  saveNewAddressAndContinue(event: Event): void {
    event.preventDefault();
    this.addressError.set(null);

    const payload: ShippingAddress = {
      fullName: this.addrFullName().trim(),
      phone: this.addrPhone().trim(),
      addressLine1: this.addrLine1().trim(),
      addressLine2: this.addrLine2().trim(),
      landmark: this.addrLandmark().trim(),
      villageOrCity: this.addrCity().trim(),
      district: this.addrDistrict().trim(),
      state: this.addrState().trim(),
      pincode: this.addrPincode().trim(),
    };

    if (!payload.fullName) {
      this.addressError.set('Recipient full name is required');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(payload.phone)) {
      this.addressError.set('Valid 10-digit recipient phone number is required');
      return;
    }
    if (!payload.addressLine1 || !payload.villageOrCity || !payload.district || !payload.state) {
      this.addressError.set('Please fill house/street, village/city, district, and state');
      return;
    }
    if (!/^\d{6}$/.test(payload.pincode)) {
      this.addressError.set('Valid 6-digit pincode is required');
      return;
    }

    this.addressBusy.set(true);
    this.marketService.addAddress({ ...payload, isDefault: true }).subscribe({
      next: (res: any) => {
        this.addressBusy.set(false);
        if (res?.body?.success) {
          const saved: SavedCustomerAddress = res.body.data.address;
          this.selectedAddressId.set(saved.id);
          this.showNewAddressForm.set(false);
          this.checkoutStep.set('PAYMENT');
        } else {
          this.addressError.set(res?.error?.message || 'Unable to save address');
        }
      },
      error: (err) => {
        this.addressBusy.set(false);
        this.addressError.set(err?.error?.message || 'Server error while saving address');
      },
    });
  }

  proceedFromSavedAddress(): void {
    if (!this.selectedAddressId()) {
      this.addressError.set('Please select or add a delivery address');
      return;
    }
    this.checkoutStep.set('PAYMENT');
  }

  initiatePaymentOrCod(): void {
    this.checkoutError.set(null);
    const items = this.cartItems().map((i) => ({
      productId: i.productId,
      tierId: i.tierId,
      quantity: i.quantity,
    }));

    this.checkoutBusy.set(true);
    this.marketService
      .checkout({
        items,
        paymentMethod: this.paymentMethod(),
        addressId: this.selectedAddressId(),
      })
      .subscribe({
        next: (res: any) => {
          this.checkoutBusy.set(false);
          if (res?.body?.success) {
            const data = res.body.data;
            this.initiatedCheckoutGroupId.set(data.checkoutGroupId);
            this.initiatedPayable.set(data.totalPayable);
            this.placedOrders.set(data.orders || []);

            if (data.requiresPaymentGateway) {
              this.checkoutStep.set('GATEWAY');
            } else {
              this.confirmedPaymentRef.set(data.orders?.[0]?.paymentReference || 'COD');
              this.marketService.clearCart();
              this.loadProducts();
              this.loadFilters();
              this.checkoutStep.set('SUCCESS');
              this.notification.success('Order placed successfully!');
            }
          } else {
            this.checkoutError.set(res?.error?.message || res?.body?.message || 'Checkout failed');
            this.loadProducts();
            this.loadFilters();
          }
        },
        error: (err) => {
          this.checkoutBusy.set(false);
          this.checkoutError.set(err?.error?.message || 'Unable to initiate checkout');
          this.loadProducts();
          this.loadFilters();
        },
      });
  }

  completeGatewayPayment(action: 'SUCCESS' | 'FAILED'): void {
    this.checkoutError.set(null);
    if (action === 'SUCCESS' && this.paymentMethod() === 'UPI' && !this.upiId().trim().includes('@')) {
      this.checkoutError.set('Please enter a valid UPI ID (e.g., name@upi)');
      return;
    }

    this.checkoutBusy.set(true);
    this.marketService
      .confirmPayment({
        checkoutGroupId: this.initiatedCheckoutGroupId(),
        action,
      })
      .subscribe({
        next: (res: any) => {
          this.checkoutBusy.set(false);
          if (res?.body?.success) {
            this.confirmedPaymentRef.set(res.body.data?.paymentReference || null);
            this.placedOrders.set(res.body.data?.orders || []);
            this.marketService.clearCart();
            this.loadProducts();
            this.loadFilters();
            this.checkoutStep.set('SUCCESS');
            this.notification.success('Payment verified & order sent to farmer!');
          } else {
            this.checkoutError.set(res?.error?.message || res?.body?.message || 'Payment failed');
            this.loadProducts();
            this.loadFilters();
          }
        },
        error: (err) => {
          this.checkoutBusy.set(false);
          this.checkoutError.set(err?.error?.message || 'Payment failed at gateway. Please retry.');
          this.loadProducts();
          this.loadFilters();
        },
      });
  }

  closeCheckoutModal(): void {
    if (this.checkoutBusy()) return;
    this.isCheckoutOpen.set(false);
  }

  /* ------------------------------ My Orders ------------------------------ */

  openMyOrders(): void {
    if (!this.isCustomerLoggedIn()) {
      this.openStandaloneOtpModal();
      return;
    }
    this.isCheckoutOpen.set(false);
    this.isMyOrdersOpen.set(true);
    this.fetchMyOrders();
  }

  fetchMyOrders(): void {
    this.myOrdersLoading.set(true);
    this.marketService.getMyOrders().subscribe({
      next: (res: any) => {
        this.myOrdersLoading.set(false);
        if (res?.body?.success) {
          this.myOrders.set(res.body.data?.items || res.body.data?.data || []);
        } else {
          this.notification.error(res?.error?.message || 'Failed to load orders');
        }
      },
      error: (err) => {
        this.myOrdersLoading.set(false);
        this.notification.error(err?.error?.message || 'Unable to load orders');
      },
    });
  }

  cancelMyOrder(order: CropOrder): void {
    this.marketService.cancelOrder(order.id, 'Cancelled by customer').subscribe({
      next: (res: any) => {
        if (res?.body?.success) {
          this.notification.success('Order cancelled');
          this.fetchMyOrders();
          this.loadProducts();
        } else {
          this.notification.error(res?.error?.message || 'Unable to cancel order');
        }
      },
      error: (err) => {
        this.notification.error(err?.error?.message || 'Unable to cancel order');
      },
    });
  }

  getOrderProgressIndex(status: string): number {
    const steps = ['ORDER_PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    return steps.indexOf(status);
  }
}
