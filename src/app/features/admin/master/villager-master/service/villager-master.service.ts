import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export type VillagerGender = 'MALE' | 'FEMALE' | 'OTHER';
export type VillagerIdFormat = 'AUTO' | 'MANUAL';

export interface VillagerRecord {
  id: string;
  roleId: string;
  villagerCode?: string;
  fullName: string;
  firstName: string;
  lastName: string;
  fatherHusbandName: string;
  gender: VillagerGender;
  dateOfBirth?: string | null;
  age?: number | null;
  religion?: string | null;
  category: string;
  caste?: string | null;
  aadharNumber: string;
  voterId?: string | null;
  phoneNumber: string;
  email?: string | null;
  address?: string | null;
  khasraNumber?: string | null;
  stateId: string;
  districtId: string;
  subDistrictId?: string;
  blockId: string;
  gramPanchayatId?: string;
  villageId: string;
  photograph?: string | null;
  documentType?: string | null;
  documentFile?: string | null;
  status: boolean;
  is_deleted: boolean;
  createdAt?: string;
  updatedAt?: string;
  state?: { id: string; stateName?: string; name?: string };
  district?: { id: string; name: string };
  subDistrict?: { id: string; name: string };
  block?: { id: string; name: string };
  gramPanchayat?: { id: string; name: string };
  village?: { id: string; name: string };
}

export interface VillagerFormPayload {
  villagerIdFormat: VillagerIdFormat;
  villagerCode?: string;
  firstName: string;
  lastName: string;
  fatherHusbandName: string;
  gender: VillagerGender;
  dateOfBirth?: string;
  age?: number | null;
  religion?: string;
  category: string;
  caste?: string;
  aadharNumber: string;
  voterId?: string;
  phoneNumber: string;
  email?: string;
  address?: string;
  khasraNumber?: string;
  stateId: string;
  districtId: string;
  subDistrictId?: string;
  blockId: string;
  gramPanchayatId?: string;
  villageId: string;
  documentType?: string;
  photograph?: string | null;
  documentFile?: string | null;
  password?: string;
  status: boolean;
}

export interface VillagerListFilters {
  stateId?: string;
  districtId?: string;
  subDistrictId?: string;
  blockId?: string;
  gramPanchayatId?: string;
  villageId?: string;
}

export interface VillagerApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({
  providedIn: 'root',
})
export class VillagerMasterService {
  private readonly apiService = inject(HttpService);

  getVillagerList(
    filters: VillagerListFilters = {},
  ): Observable<HttpResponse<VillagerApiResponse<VillagerRecord[]>> | any> {
    let params = new HttpParams().set('role', 'villager');

    if (filters.stateId) params = params.set('stateId', filters.stateId);
    if (filters.districtId) params = params.set('districtId', filters.districtId);
    if (filters.subDistrictId) params = params.set('subDistrictId', filters.subDistrictId);
    if (filters.blockId) params = params.set('blockId', filters.blockId);
    if (filters.gramPanchayatId) {
      params = params.set('gramPanchayatId', filters.gramPanchayatId);
    }
    if (filters.villageId) params = params.set('villageId', filters.villageId);

    return this.apiService.get(API_CONSTANT.userList, { params });
  }

  getVillagerById(
    id: string,
  ): Observable<HttpResponse<VillagerApiResponse<VillagerRecord>> | any> {
    return this.apiService.get(`${API_CONSTANT.villagerGet}/${id}`);
  }

  createVillager(
    payload: VillagerFormPayload | Record<string, any>,
  ): Observable<HttpResponse<VillagerApiResponse<VillagerRecord>> | any> {
    return this.apiService.post(API_CONSTANT.villagerCreate, payload);
  }

  updateVillager(
    id: string,
    payload: Partial<VillagerFormPayload> | Record<string, any>,
  ): Observable<HttpResponse<VillagerApiResponse<VillagerRecord>> | any> {
    return this.apiService.put(`${API_CONSTANT.villagerUpdate}/${id}`, payload);
  }

  deleteVillager(id: string): Observable<HttpResponse<VillagerApiResponse<unknown>> | any> {
    return this.apiService.delete(`${API_CONSTANT.villagerDelete}/${id}`);
  }
}
