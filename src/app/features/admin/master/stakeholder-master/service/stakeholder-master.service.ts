import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface StakeholderRecord {
  id: string;
  roleId: string;
  fullName: string;
  email: string;
  username: string;
  phoneNumber: string;
  organization: string;
  designation: string;
  stateId: string | null;
  districtId: string | null;
  photograph?: string | null;
  status: boolean;
  is_deleted: boolean;
  createdAt?: string;
  updatedAt?: string;
  state?: { id: string; stateName?: string; name?: string } | null;
  district?: { id: string; name: string } | null;
}

export interface StakeholderCreatePayload {
  fullName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  phoneNumber: string;
  organization: string;
  designation: string;
  stateId: string | null;
  districtId: string | null;
  photograph?: string | null;
  status: boolean;
}

export interface StakeholderUpdatePayload {
  fullName: string;
  email: string;
  username: string;
  password?: string;
  confirmPassword?: string;
  phoneNumber: string;
  organization: string;
  designation: string;
  stateId: string | null;
  districtId: string | null;
  photograph?: string | null;
  removePhotograph?: boolean;
  status: boolean;
}

export interface StakeholderListFilters {
  stateId?: string;
  districtId?: string;
}

export interface StakeholderApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({
  providedIn: 'root',
})
export class StakeholderMasterService {
  private readonly apiService = inject(HttpService);

  getStakeholderList(
    filters: StakeholderListFilters = {},
  ): Observable<HttpResponse<StakeholderApiResponse<StakeholderRecord[]>> | any> {
    let params = new HttpParams().set('role', 'stakeholder');

    if (filters.stateId) params = params.set('stateId', filters.stateId);
    if (filters.districtId) params = params.set('districtId', filters.districtId);

    return this.apiService.get(API_CONSTANT.userList, { params });
  }

  getStakeholderById(
    id: string,
  ): Observable<HttpResponse<StakeholderApiResponse<StakeholderRecord>> | any> {
    return this.apiService.get(`${API_CONSTANT.stakeholderGet}/${id}`);
  }

  createStakeholder(
    payload: StakeholderCreatePayload,
  ): Observable<HttpResponse<StakeholderApiResponse<StakeholderRecord>> | any> {
    return this.apiService.post(API_CONSTANT.stakeholderCreate, payload);
  }

  updateStakeholder(
    id: string,
    payload: StakeholderUpdatePayload,
  ): Observable<HttpResponse<StakeholderApiResponse<StakeholderRecord>> | any> {
    return this.apiService.put(`${API_CONSTANT.stakeholderUpdate}/${id}`, payload);
  }

  deleteStakeholder(id: string): Observable<HttpResponse<StakeholderApiResponse<unknown>> | any> {
    return this.apiService.delete(`${API_CONSTANT.stakeholderDelete}/${id}`);
  }
}
