import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export type SpocType = 'SINGLE' | 'MULTIPLE';

export interface SpocVillageRef {
  id: string;
  name: string;
  gramPanchayatId?: string;
}

export interface SpocRecord {
  id: string;
  roleId: string;
  fullName: string;
  email: string;
  username: string;
  phoneNumber: string;
  stateId: string;
  districtId: string;
  subDistrictId?: string;
  blockId: string;
  gramPanchayatId?: string;
  spocType: SpocType;
  villageIds: string[];
  villages?: SpocVillageRef[];
  photograph?: string | null;
  status: boolean;
  is_deleted: boolean;
  createdAt?: string;
  updatedAt?: string;
  state?: { id: string; stateName?: string; name?: string; state_code?: string };
  district?: { id: string; name: string; district_code?: string };
  subDistrict?: { id: string; name: string; sub_district_code?: string };
  block?: { id: string; name: string; block_code?: string };
  gramPanchayat?: { id: string; name: string };
}

export interface SpocCreatePayload {
  fullName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  phoneNumber: string;
  spocType: SpocType;
  stateId: string;
  districtId: string;
  subDistrictId?: string;
  blockId: string;
  gramPanchayatId?: string;
  villageIds: string[];
  photograph?: string | null;
  status: boolean;
}

export interface SpocUpdatePayload {
  fullName: string;
  email: string;
  username: string;
  password?: string;
  confirmPassword?: string;
  phoneNumber: string;
  spocType: SpocType;
  stateId: string;
  districtId: string;
  subDistrictId?: string;
  blockId: string;
  gramPanchayatId?: string;
  villageIds: string[];
  photograph?: string | null;
  removePhotograph?: boolean;
  status: boolean;
}

export interface SpocListFilters {
  stateId?: string;
  districtId?: string;
  subDistrictId?: string;
  blockId?: string;
  gramPanchayatId?: string;
  villageId?: string;
  spocType?: SpocType | '';
}

export interface SpocApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({
  providedIn: 'root',
})
export class SpocMasterService {
  private readonly apiService = inject(HttpService);

  getSpocList(
    filters: SpocListFilters = {},
  ): Observable<HttpResponse<SpocApiResponse<SpocRecord[]>> | any> {
    let params = new HttpParams().set('role', 'spoc');

    if (filters.stateId) params = params.set('stateId', filters.stateId);
    if (filters.districtId) params = params.set('districtId', filters.districtId);
    if (filters.subDistrictId) params = params.set('subDistrictId', filters.subDistrictId);
    if (filters.blockId) params = params.set('blockId', filters.blockId);
    if (filters.gramPanchayatId) {
      params = params.set('gramPanchayatId', filters.gramPanchayatId);
    }
    if (filters.villageId) params = params.set('villageId', filters.villageId);
    if (filters.spocType) params = params.set('spocType', filters.spocType);

    return this.apiService.get(API_CONSTANT.userList, { params });
  }

  getSpocById(id: string): Observable<HttpResponse<SpocApiResponse<SpocRecord>> | any> {
    return this.apiService.get(`${API_CONSTANT.spocGet}/${id}`);
  }

  createSpoc(
    payload: SpocCreatePayload,
  ): Observable<HttpResponse<SpocApiResponse<SpocRecord>> | any> {
    return this.apiService.post(API_CONSTANT.spocCreate, payload);
  }

  updateSpoc(
    id: string,
    payload: SpocUpdatePayload,
  ): Observable<HttpResponse<SpocApiResponse<SpocRecord>> | any> {
    return this.apiService.put(`${API_CONSTANT.spocUpdate}/${id}`, payload);
  }

  deleteSpoc(id: string): Observable<HttpResponse<SpocApiResponse<unknown>> | any> {
    return this.apiService.delete(`${API_CONSTANT.spocDelete}/${id}`);
  }
}
