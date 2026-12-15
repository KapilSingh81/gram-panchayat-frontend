import { HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { enviornment } from '../../../../enviornment/enviornment';
import { API_CONSTANT } from '../../shared/constant/api.constant';
import { HttpService } from '../../shared/services/http.services.ts/http.services';
import { resolveMediaUrl } from '../../shared/utils/file-base64.util';
import type {
  ServiceIssueListFilters,
  UpdateServiceIssuePayload,
} from '../../spoc/services/spoc.service';

export interface ServiceCategoryOption {
  id: string;
  category_name: string;
  remarks?: string | null;
}

export type CropCategory =
  | 'GRAINS'
  | 'VEGETABLES'
  | 'FRUITS'
  | 'PULSES'
  | 'SPICES'
  | 'OILSEEDS'
  | 'DAIRY'
  | 'ORGANIC_FERTILIZER'
  | 'OTHER';

export type CropUnit =
  | 'KG'
  | 'G'
  | 'QUINTAL'
  | 'TON'
  | 'LITER'
  | 'ML'
  | 'PIECE'
  | 'DOZEN'
  | 'BUNCH';

export type QualityGrade = 'PREMIUM' | 'GRADE_A' | 'STANDARD';

export type CropOrderStatus =
  | 'PAYMENT_PENDING'
  | 'ORDER_PLACED'
  | 'CONFIRMED'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface CropPriceTier {
  id?: string;
  label: string;
  quantity: number;
  unit: CropUnit;
  price: number;
  mrp?: number | null;
}

export interface CropProduct {
  id: string;
  villagerId: string;
  cropName: string;
  cropCategory: CropCategory;
  variety?: string | null;
  description?: string | null;
  qualityGrade: QualityGrade;
  isOrganic: boolean;
  harvestDate?: string | null;
  stockQuantity: number;
  stockUnit: CropUnit;
  basePricePerUnit: number;
  priceTiers: CropPriceTier[];
  images: string[];
  shelfLifeDays?: number | null;
  minOrderNote?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  villager?: {
    id: string;
    fullName?: string;
    firstName?: string;
    lastName?: string;
    villagerCode?: string;
    phoneNumber?: string;
  };
  village?: { id: string; name: string; village_code?: string } | null;
  gramPanchayat?: { id: string; name: string } | null;
  block?: { id: string; name: string } | null;
  district?: { id: string; name: string } | null;
  state?: { id: string; stateName: string } | null;
}

export interface CropOrderItem {
  id: string;
  productId: string;
  cropName: string;
  variety?: string | null;
  productImage?: string | null;
  tierId: string;
  tierLabel: string;
  packQuantity: number;
  packUnit: CropUnit;
  stockDeductedInProductUnit: number;
  productStockUnit: CropUnit;
  itemCount: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderStatusHistoryEntry {
  status: CropOrderStatus;
  note?: string;
  updatedBy?: string;
  timestamp: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  villageOrCity: string;
  district: string;
  state: string;
  pincode: string;
}

export interface CropOrder {
  id: string;
  orderNumber: string;
  checkoutGroupId: string;
  customerId: string;
  villagerId: string;
  shippingAddress: ShippingAddress;
  paymentMethod: 'UPI' | 'CARD' | 'NET_BANKING' | 'COD';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'COD_PENDING';
  paymentReference?: string | null;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  orderStatus: CropOrderStatus;
  statusHistory: OrderStatusHistoryEntry[];
  trackingNote?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  createdAt?: string;
  customer?: {
    id: string;
    fullName?: string | null;
    phoneNumber?: string;
  };
  villager?: {
    id: string;
    fullName?: string;
    villagerCode?: string;
    phoneNumber?: string;
  };
  items: CropOrderItem[];
}

export interface VillagerDashboardData {
  summary: {
    totalProducts: number;
    activeProducts: number;
    outOfStockProducts: number;
    totalOrders: number;
    pendingActionOrders: number;
    inTransitOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
  };
  statusBreakdown: Array<{ status: CropOrderStatus; count: number }>;
  topCrops: Array<{ cropName: string; ordersCount: number; revenue: number }>;
  lowStockProducts: Array<{
    id: string;
    cropName: string;
    stockQuantity: number;
    stockUnit: CropUnit;
  }>;
  recentOrders: CropOrder[];
}

export interface VillagerField {
  id: string;
  villagerId: string;
  plot_no: string;
  khata_no: string;
  area_hectare: number;
  owner_name: string;
  guardian_name: string;
  residence: string;
  geojson: any;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  village?: { id: string; name: string; village_code?: string } | null;
  gramPanchayat?: { id: string; name: string } | null;
  block?: { id: string; name: string } | null;
  district?: { id: string; name: string } | null;
  state?: { id: string; stateName: string } | null;
}

export interface VillagerFieldPayload {
  plot_no: string;
  khata_no: string;
  area_hectare: number;
  owner_name: string;
  guardian_name: string;
  residence: string;
  geojson: any;
  isActive?: boolean;
  villagerId?: string;
}

export interface VillageBoundaryContext {
  id: string;
  name: string;
  village_code?: string | null;
  geometry: any;
}

export interface FarmerFieldProfile {
  id: string;
  fullName: string;
  fatherHusbandName: string;
  address: string;
  khasraNumber: string;
  villageId?: string | null;
  villageName?: string | null;
}

export interface VillagerFamilyMember {
  id: string;
  villagerId: string;
  name: string;
  relation: string;
  age: number;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  isInVillage: boolean;
  residingStatus?: 'IN_VILLAGE' | 'OUT_OF_VILLAGE';
  currentLocation?: string | null;
  occupation?: string | null;
  education?: string | null;
  phoneNumber?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface VillagerFamilyMemberPayload {
  name: string;
  relation: string;
  age: number;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  isInVillage: boolean;
  currentLocation?: string;
  occupation?: string;
  education?: string;
  phoneNumber?: string;
  notes?: string;
  villagerId?: string;
}

export const FAMILY_RELATION_OPTIONS = [
  'Father',
  'Mother',
  'Spouse',
  'Son',
  'Daughter',
  'Brother',
  'Sister',
  'Grandfather',
  'Grandmother',
  'Uncle',
  'Aunt',
  'Other',
];

export const CROP_CATEGORY_OPTIONS: Array<{ value: CropCategory; label: string }> = [
  { value: 'GRAINS', label: 'Grains & Cereals' },
  { value: 'VEGETABLES', label: 'Fresh Vegetables' },
  { value: 'FRUITS', label: 'Fresh Fruits' },
  { value: 'PULSES', label: 'Pulses & Lentils' },
  { value: 'SPICES', label: 'Spices & Herbs' },
  { value: 'OILSEEDS', label: 'Oilseeds' },
  { value: 'DAIRY', label: 'Dairy & Farm Fresh' },
  { value: 'ORGANIC_FERTILIZER', label: 'Organic Manure / Seeds' },
  { value: 'OTHER', label: 'Other Farm Produce' },
];

export const CROP_UNIT_OPTIONS: Array<{ value: CropUnit; label: string }> = [
  { value: 'KG', label: 'kg (Kilogram)' },
  { value: 'G', label: 'g (Gram)' },
  { value: 'QUINTAL', label: 'Quintal (100 kg)' },
  { value: 'TON', label: 'Ton (1000 kg)' },
  { value: 'LITER', label: 'Liter' },
  { value: 'ML', label: 'ml (Milliliter)' },
  { value: 'PIECE', label: 'Piece' },
  { value: 'DOZEN', label: 'Dozen (12 pcs)' },
  { value: 'BUNCH', label: 'Bunch' },
];

export const QUALITY_GRADE_OPTIONS: Array<{ value: QualityGrade; label: string }> = [
  { value: 'PREMIUM', label: 'Premium Export Quality' },
  { value: 'GRADE_A', label: 'Grade A (Farm Fresh)' },
  { value: 'STANDARD', label: 'Standard' },
];

const BACKEND_ORIGIN = enviornment.baseUrl.replace(/\/api\/?$/, '');

export function resolveCropImageUrl(path?: string | null): string {
  return resolveMediaUrl(path, BACKEND_ORIGIN);
}

export function getUnitDisplayLabel(unit?: string | null): string {
  switch (unit) {
    case 'KG':
      return 'kg';
    case 'G':
      return 'g';
    case 'QUINTAL':
      return 'Quintal';
    case 'TON':
      return 'Ton';
    case 'LITER':
      return 'L';
    case 'ML':
      return 'ml';
    case 'PIECE':
      return 'pc';
    case 'DOZEN':
      return 'Dozen';
    case 'BUNCH':
      return 'Bunch';
    default:
      return unit || '';
  }
}

export function getCategoryLabel(category?: string | null): string {
  return (
    CROP_CATEGORY_OPTIONS.find((c) => c.value === category)?.label ||
    (category ? category.replace(/_/g, ' ') : 'Produce')
  );
}

export function getOrderStatusLabel(status?: string | null): string {
  switch (status) {
    case 'PAYMENT_PENDING':
      return 'Payment Pending';
    case 'ORDER_PLACED':
      return 'Order Placed';
    case 'CONFIRMED':
      return 'Confirmed';
    case 'PACKED':
      return 'Packed';
    case 'SHIPPED':
      return 'Shipped';
    case 'OUT_FOR_DELIVERY':
      return 'Out for Delivery';
    case 'DELIVERED':
      return 'Delivered';
    case 'CANCELLED':
      return 'Cancelled';
    default:
      return status || 'Unknown';
  }
}

export function getOrderStatusBadgeClass(status?: string | null): string {
  switch (status) {
    case 'DELIVERED':
      return 'gp-badge gp-badge-success';
    case 'SHIPPED':
    case 'OUT_FOR_DELIVERY':
      return 'gp-badge bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200';
    case 'CONFIRMED':
    case 'PACKED':
      return 'gp-badge bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200';
    case 'CANCELLED':
      return 'gp-badge gp-badge-danger';
    case 'ORDER_PLACED':
    case 'PAYMENT_PENDING':
    default:
      return 'gp-badge gp-badge-warning';
  }
}

@Injectable({
  providedIn: 'root',
})
export class VillagerPortalService {
  private readonly http = inject(HttpService);

  getDashboard(villagerId?: string): Observable<any> {
    let params = new HttpParams();
    if (villagerId) params = params.set('villagerId', villagerId);
    return this.http.get(API_CONSTANT.villagerDashboard, { params });
  }

  getProducts(filters: {
    page?: number;
    limit?: number;
    search?: string;
    cropCategory?: string;
    isActive?: string;
    villagerId?: string;
  } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.page) params = params.set('page', String(filters.page));
    if (filters.limit) params = params.set('limit', String(filters.limit));
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.cropCategory) params = params.set('cropCategory', filters.cropCategory);
    if (filters.isActive !== undefined && filters.isActive !== '') {
      params = params.set('isActive', filters.isActive);
    }
    if (filters.villagerId) params = params.set('villagerId', filters.villagerId);
    return this.http.get(API_CONSTANT.villagerProducts, { params });
  }

  getProductById(id: string): Observable<any> {
    return this.http.get(`${API_CONSTANT.villagerProducts}/${id}`);
  }

  createProduct(payload: Record<string, any>): Observable<any> {
    return this.http.post(API_CONSTANT.villagerProducts, payload);
  }

  updateProduct(id: string, payload: Record<string, any>): Observable<any> {
    return this.http.put(`${API_CONSTANT.villagerProducts}/${id}`, payload);
  }

  updateStock(
    id: string,
    payload: { stockQuantity?: number; isActive?: boolean },
  ): Observable<any> {
    return this.http.patch(`${API_CONSTANT.villagerProducts}/${id}/stock`, payload);
  }

  deleteProduct(id: string): Observable<any> {
    return this.http.delete(`${API_CONSTANT.villagerProducts}/${id}`);
  }

  getOrders(filters: {
    page?: number;
    limit?: number;
    orderStatus?: string;
    search?: string;
    villagerId?: string;
  } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.page) params = params.set('page', String(filters.page));
    if (filters.limit) params = params.set('limit', String(filters.limit));
    if (filters.orderStatus) params = params.set('orderStatus', filters.orderStatus);
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.villagerId) params = params.set('villagerId', filters.villagerId);
    return this.http.get(API_CONSTANT.villagerOrders, { params });
  }

  getOrderById(id: string): Observable<any> {
    return this.http.get(`${API_CONSTANT.villagerOrders}/${id}`);
  }

  updateOrderStatus(
    id: string,
    payload: { orderStatus: CropOrderStatus; note?: string; trackingNote?: string },
  ): Observable<any> {
    return this.http.patch(`${API_CONSTANT.villagerOrders}/${id}/status`, payload);
  }

  getFields(filters: { search?: string; villagerId?: string } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.villagerId) params = params.set('villagerId', filters.villagerId);
    return this.http.get(API_CONSTANT.villagerFields, { params });
  }

  getFieldById(id: string): Observable<any> {
    return this.http.get(`${API_CONSTANT.villagerFields}/${id}`);
  }

  createField(payload: VillagerFieldPayload): Observable<any> {
    return this.http.post(API_CONSTANT.villagerFields, payload);
  }

  updateField(id: string, payload: VillagerFieldPayload): Observable<any> {
    return this.http.put(`${API_CONSTANT.villagerFields}/${id}`, payload);
  }

  deleteField(id: string): Observable<any> {
    return this.http.delete(`${API_CONSTANT.villagerFields}/${id}`);
  }

  getFamilyMembers(
    filters: { residingStatus?: string; search?: string; villagerId?: string } = {},
  ): Observable<any> {
    let params = new HttpParams();
    if (filters.residingStatus) params = params.set('residingStatus', filters.residingStatus);
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.villagerId) params = params.set('villagerId', filters.villagerId);
    return this.http.get(API_CONSTANT.villagerFamilyMembers, { params });
  }

  createFamilyMember(payload: VillagerFamilyMemberPayload): Observable<any> {
    return this.http.post(API_CONSTANT.villagerFamilyMembers, payload);
  }

  updateFamilyMember(id: string, payload: VillagerFamilyMemberPayload): Observable<any> {
    return this.http.put(`${API_CONSTANT.villagerFamilyMembers}/${id}`, payload);
  }

  deleteFamilyMember(id: string): Observable<any> {
    return this.http.delete(`${API_CONSTANT.villagerFamilyMembers}/${id}`);
  }

  getServiceCategories(): Observable<any> {
    return this.http.get(API_CONSTANT.categoryDdl);
  }

  listMyServiceIssues(filters: ServiceIssueListFilters = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.categoryId) params = params.set('categoryId', filters.categoryId);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.page) params = params.set('page', String(filters.page));
    if (filters.limit) params = params.set('limit', String(filters.limit));
    return this.http.get(API_CONSTANT.serviceIssueList, { params });
  }

  getMyServiceIssueById(id: string): Observable<any> {
    return this.http.get(`${API_CONSTANT.serviceIssueGet}/${id}`);
  }

  createMyServiceIssue(payload: {
    categoryId: string;
    remarks: string;
    villageId?: string;
    villagerId?: string;
  }): Observable<any> {
    return this.http.post(API_CONSTANT.serviceIssueCreate, payload);
  }

  updateMyServiceIssue(id: string, payload: UpdateServiceIssuePayload): Observable<any> {
    return this.http.put(`${API_CONSTANT.serviceIssueUpdate}/${id}`, payload);
  }

  cancelMyServiceIssue(id: string, statusRemarks?: string): Observable<any> {
    return this.http.patch(`${API_CONSTANT.serviceIssueStatus}/${id}`, {
      status: 'CANCELLED',
      ...(statusRemarks ? { statusRemarks } : {}),
    });
  }

  deleteMyServiceIssue(id: string): Observable<any> {
    return this.http.delete(`${API_CONSTANT.serviceIssueDelete}/${id}`);
  }
}
