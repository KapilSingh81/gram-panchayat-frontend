import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../shared/constant/api.constant';
import { HttpService } from '../../shared/services/http.services.ts/http.services';
import { VillagerRecord } from '../../admin/master/villager-master/service/villager-master.service';

export type ServiceIssueStatus =
  | 'PENDING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'OPEN'
  | 'CLOSED'
  | 'CANCEL';

export type CanonicalIssueStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export interface SpocAssignedVillage {
  id: string;
  name: string;
  village_code?: string | null;
  gramPanchayatId?: string | null;
  blockId?: string | null;
  gramPanchayat?: { id: string; name: string; blockId?: string } | null;
  block?: { id: string; name: string; subDistrictId?: string } | null;
}

export interface SpocServiceCategory {
  categoryId: string;
  serviceName: string;
  open: number;
  close: number;
  cancel: number;
  total: number;
}

export interface SpocDashboardSummary {
  total: number;
  pending: number;
  completed: number;
  cancelled: number;
  totalVillagers: number;
  assignedVillagesCount: number;
}

export interface ServiceIssueRecord {
  id: string;
  issueNumber?: string | null;
  villageId?: string;
  villagerId?: string;
  categoryId?: string;
  remarks?: string | null;
  status: ServiceIssueStatus;
  statusRemarks?: string | null;
  createdAt?: string;
  updatedAt?: string;
  village?: { id: string; name: string; village_code?: string | null } | null;
  villager?: {
    id: string;
    fullName?: string;
    firstName?: string;
    lastName?: string;
    villagerCode?: string | null;
    phoneNumber?: string | null;
  } | null;
  category?: {
    id: string;
    category_name?: string;
    name?: string;
    categoryName?: string;
  } | null;
  service?: {
    id: string;
    name?: string;
    category_name?: string;
    categoryName?: string;
  } | null;
  issuedBy?: { id: string; fullName?: string; username?: string } | null;
  villageName?: string | null;
  villagerName?: string | null;
  villagerCode?: string | null;
  categoryName?: string | null;
  serviceName?: string | null;
}

export interface SpocDashboardFilters {
  villageId?: string;
  categoryId?: string;
  fromDate?: string;
  toDate?: string;
  spocId?: string;
}

export interface SpocDashboardData {
  assignedVillages: SpocAssignedVillage[];
  filters: {
    villageId: string | null;
    categoryId: string | null;
    fromDate: string | null;
    toDate: string | null;
  };
  summary: SpocDashboardSummary;
  serviceChart: SpocServiceCategory[];
  latestServices: ServiceIssueRecord[];
}

export interface CreateServiceIssuePayload {
  villageId?: string;
  villagerId: string;
  categoryId: string;
  remarks: string;
}

export interface UpdateServiceIssuePayload {
  categoryId?: string;
  remarks?: string;
  status?: CanonicalIssueStatus;
  statusRemarks?: string;
}

export interface UpdateServiceIssueStatusPayload {
  status: CanonicalIssueStatus;
  statusRemarks?: string;
}

export interface ServiceIssueListFilters {
  villageId?: string;
  villagerId?: string;
  categoryId?: string;
  status?: ServiceIssueStatus | '';
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface SpocVillagerListFilters {
  villageId?: string;
  status?: 'true' | 'false' | '';
  search?: string;
}

export interface SpocApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class SpocService {
  private readonly apiService = inject(HttpService);

  private buildParams(filters: Record<string, unknown>): HttpParams {
    let params = new HttpParams();
    for (const [key, val] of Object.entries(filters)) {
      if (val !== undefined && val !== null && val !== '') {
        params = params.set(key, String(val));
      }
    }
    return params;
  }

  getSpocDashboard(
    filters: SpocDashboardFilters = {},
  ): Observable<HttpResponse<SpocApiResponse<SpocDashboardData>> | any> {
    const params = this.buildParams({ ...filters });
    return this.apiService.get(API_CONSTANT.spocDashboard, { params });
  }

  getSpocVillages(
    spocId?: string,
  ): Observable<HttpResponse<SpocApiResponse<SpocAssignedVillage[]>> | any> {
    const params = this.buildParams({ spocId });
    return this.apiService.get(API_CONSTANT.spocVillages, { params });
  }

  createServiceIssue(
    payload: CreateServiceIssuePayload,
  ): Observable<HttpResponse<SpocApiResponse<ServiceIssueRecord>> | any> {
    return this.apiService.post(API_CONSTANT.serviceIssueCreate, payload);
  }

  listServiceIssues(
    filters: ServiceIssueListFilters = {},
  ): Observable<HttpResponse<SpocApiResponse<any>> | any> {
    const params = this.buildParams({ ...filters });
    return this.apiService.get(API_CONSTANT.serviceIssueList, { params });
  }

  getServiceIssueById(
    id: string,
  ): Observable<HttpResponse<SpocApiResponse<ServiceIssueRecord>> | any> {
    return this.apiService.get(`${API_CONSTANT.serviceIssueGet}/${id}`);
  }

  updateServiceIssue(
    id: string,
    payload: UpdateServiceIssuePayload,
  ): Observable<HttpResponse<SpocApiResponse<ServiceIssueRecord>> | any> {
    return this.apiService.put(`${API_CONSTANT.serviceIssueUpdate}/${id}`, payload);
  }

  updateServiceIssueStatus(
    id: string,
    payload: UpdateServiceIssueStatusPayload,
  ): Observable<HttpResponse<SpocApiResponse<ServiceIssueRecord>> | any> {
    return this.apiService.patch(`${API_CONSTANT.serviceIssueStatus}/${id}`, payload);
  }

  deleteServiceIssue(id: string): Observable<HttpResponse<SpocApiResponse<unknown>> | any> {
    return this.apiService.delete(`${API_CONSTANT.serviceIssueDelete}/${id}`);
  }

  getSpocVillagersList(
    filters: SpocVillagerListFilters = {},
  ): Observable<HttpResponse<SpocApiResponse<VillagerRecord[]>> | any> {
    const params = this.buildParams({ ...filters });
    return this.apiService.get(API_CONSTANT.spocVillagers, { params });
  }
}

export function normalizeIssueStatus(status?: string | null): CanonicalIssueStatus {
  const s = (status || '').toUpperCase().trim();
  if (s === 'COMPLETED' || s === 'CLOSED') return 'COMPLETED';
  if (s === 'CANCELLED' || s === 'CANCEL') return 'CANCELLED';
  return 'PENDING';
}

export function getIssueStatusLabel(status?: string | null): string {
  const canonical = normalizeIssueStatus(status);
  if (canonical === 'COMPLETED') return 'Completed';
  if (canonical === 'CANCELLED') return 'Cancelled';
  return 'Pending (Open)';
}

export function getIssueStatusBadgeClass(status?: string | null): string {
  const canonical = normalizeIssueStatus(status);
  if (canonical === 'COMPLETED') return 'gp-badge-success';
  if (canonical === 'CANCELLED') return 'gp-badge-danger';
  return 'gp-badge-warning';
}

export function getIssueCategoryName(issue: ServiceIssueRecord | null | undefined): string {
  if (!issue) return '—';
  return (
    issue.category?.category_name ||
    issue.category?.categoryName ||
    issue.category?.name ||
    issue.service?.category_name ||
    issue.service?.categoryName ||
    issue.service?.name ||
    issue.categoryName ||
    issue.serviceName ||
    '—'
  );
}

export function getIssueVillagerName(issue: ServiceIssueRecord | null | undefined): string {
  if (!issue) return '—';
  const combined = [issue.villager?.firstName, issue.villager?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  return issue.villager?.fullName || combined || issue.villagerName || '—';
}

export function getIssueVillagerCode(issue: ServiceIssueRecord | null | undefined): string {
  if (!issue) return '';
  return issue.villager?.villagerCode || issue.villagerCode || '';
}

export function getIssueVillageName(issue: ServiceIssueRecord | null | undefined): string {
  if (!issue) return '—';
  return issue.village?.name || issue.villageName || '—';
}

export function extractServiceIssueList(body: any): {
  items: ServiceIssueRecord[];
  total: number;
  totalPages: number | null;
  isServerPaginated: boolean;
} {
  const data = body?.data;
  if (Array.isArray(data)) {
    const pagination = body?.pagination || body?.meta;
    const total = Number(pagination?.total ?? data.length);
    const totalPages = pagination?.totalPages ? Number(pagination.totalPages) : null;
    return {
      items: data,
      total,
      totalPages,
      isServerPaginated: Boolean(pagination && (pagination.total !== undefined || pagination.totalPages !== undefined)),
    };
  }

  if (data && typeof data === 'object') {
    const items: ServiceIssueRecord[] =
      data.rows || data.items || data.issues || data.records || data.list || data.serviceIssues || [];
    const pagination = data.pagination || data.meta || body?.pagination || body?.meta;
    const total = Number(pagination?.total ?? data.total ?? data.count ?? items.length);
    const totalPages =
      pagination?.totalPages ?? data.totalPages ?? null;
    return {
      items: Array.isArray(items) ? items : [],
      total,
      totalPages: totalPages !== null ? Number(totalPages) : null,
      isServerPaginated: true,
    };
  }

  return { items: [], total: 0, totalPages: null, isServerPaginated: false };
}
