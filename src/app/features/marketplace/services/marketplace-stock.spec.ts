import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { HttpService } from '../../shared/services/http.services.ts/http.services';
import { CropPriceTier, CropProduct } from '../../villager/services/villager-portal.service';
import { convertCropUnit, MarketplaceService } from './marketplace.service';

const makeWheatProduct = (stockQuantity: number): CropProduct => ({
  id: 'prod-wheat-1',
  villagerId: 'farmer-1',
  cropName: 'Wheat (गेहूँ)',
  cropCategory: 'GRAINS',
  qualityGrade: 'GRADE_A',
  isOrganic: false,
  stockQuantity,
  stockUnit: 'KG',
  basePricePerUnit: 40,
  priceTiers: [
    { id: 'tier-5kg', label: '5 kg', quantity: 5, unit: 'KG', price: 200 },
    { id: 'tier-10kg', label: '10 kg', quantity: 10, unit: 'KG', price: 380 },
  ],
  images: [],
  isActive: true,
});

describe('MarketplaceService stock & unit enforcement', () => {
  let service: MarketplaceService;

  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
    TestBed.configureTestingModule({
      providers: [
        MarketplaceService,
        {
          provide: HttpService,
          useValue: {
            get: () => of({}),
            post: () => of({}),
            patch: () => of({}),
            delete: () => of({}),
          },
        },
      ],
    });
    service = TestBed.inject(MarketplaceService);
    service.clearCart();
  });

  it('converts compatible crop units accurately', () => {
    expect(convertCropUnit(1, 'QUINTAL', 'KG')).toBe(100);
    expect(convertCropUnit(500, 'G', 'KG')).toBe(0.5);
    expect(convertCropUnit(1, 'KG', 'LITER')).toBeNull();
  });

  it('caps cart additions to remaining 5 kg when 10 kg had 5 kg already ordered', () => {
    const wheat5kgLeft = makeWheatProduct(5);
    const tier5kg: CropPriceTier = wheat5kgLeft.priceTiers[0];
    const tier10kg: CropPriceTier = wheat5kgLeft.priceTiers[1];

    // 10 kg pack exceeds 5 kg remaining stock
    expect(service.isTierWithinTotalStock(wheat5kgLeft, tier10kg)).toBe(false);
    expect(service.isTierWithinTotalStock(wheat5kgLeft, tier5kg)).toBe(true);
    expect(service.getMaxAddablePacks(wheat5kgLeft, tier5kg)).toBe(1);

    // Try adding 2 x 5kg packs (= 10 kg) -> capped to 1 x 5kg pack
    const res1 = service.addToCart(wheat5kgLeft, tier5kg, 2);
    expect(res1).toEqual({ added: 1, capped: true, maxAllowed: 1 });
    expect(service.cartCount()).toBe(1);

    // Trying to add another 5 kg pack -> rejected (0 left)
    const res2 = service.addToCart(wheat5kgLeft, tier5kg, 1);
    expect(res2).toEqual({ added: 0, capped: true, maxAllowed: 0 });

    // Trying to increment in cart -> capped at 1
    const upd = service.updateCartQuantity(wheat5kgLeft.id, tier5kg.id!, 3);
    expect(upd).toEqual({ updated: 1, capped: true });
  });

  it('reconciles cart quantities when live server stock drops or reaches 0', () => {
    const wheat10kg = makeWheatProduct(10);
    const tier5kg = wheat10kg.priceTiers[0];

    service.addToCart(wheat10kg, tier5kg, 2);
    expect(service.cartCount()).toBe(2);

    // Another buyer buys 5 kg -> 5 kg remaining
    expect(service.reconcileCartWithProducts([makeWheatProduct(5)])).toBe(true);
    expect(service.cartItems()[0].quantity).toBe(1);

    // Remaining 5 kg bought -> 0 left -> removed from cart
    expect(service.reconcileCartWithProducts([makeWheatProduct(0)])).toBe(true);
    expect(service.cartItems().length).toBe(0);

    // When full catalog omits an out-of-stock item, reconcile removes it too
    service.addToCart(wheat10kg, tier5kg, 1);
    expect(service.cartItems().length).toBe(1);
    expect(service.reconcileCartWithProducts([], true)).toBe(true);
    expect(service.cartItems().length).toBe(0);
  });
});
