import { HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface RoleOption {
  id: string;
  name: string;
  status: boolean;
}

export interface AnyUserRecord {
  id: string;
  roleId: string;
  fullName: string;
  firstName?: string | null;
  lastName?: string | null;
  fatherHusbandName?: string | null;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  category?: string | null;
  aadharNumber?: string | null;
  khasraNumber?: string | null;
  email?: string | null;
  username?: string | null;
  phoneNumber: string;
  organization?: string | null;
  designation?: string | null;
  address?: string | null;
  spocType?: 'SINGLE' | 'MULTIPLE' | null;
  villageIds?: string[];
  villages?: Array<{ id: string; name: string }>;
  stateId?: string | null;
  districtId?: string | null;
  subDistrictId?: string | null;
  blockId?: string | null;
  gramPanchayatId?: string | null;
  villageId?: string | null;
  villagerCode?: string | null;
  photograph?: string | null;
  status: boolean;
  is_deleted: boolean;
  role?: { id: string; name: string } | null;
  state?: { id: string; stateName?: string; name?: string } | null;
  district?: { id: string; name: string } | null;
  village?: { id: string; name: string } | null;
}

@Injectable({
  providedIn: 'root',
})
export class UserMasterService {
  private readonly apiService = inject(HttpService);

  getRoles(): Observable<any> {
    return this.apiService.get(API_CONSTANT.roleList);
  }

  getUsers(filters: { roleId?: string; search?: string; status?: string } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.roleId) params = params.set('roleId', filters.roleId);
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.status) params = params.set('status', filters.status);
    return this.apiService.get(API_CONSTANT.userList, { params });
  }

  createUser(payload: Record<string, any>): Observable<any> {
    return this.apiService.post(API_CONSTANT.userCreate, payload);
  }

  updateUser(id: string, payload: Record<string, any>): Observable<any> {
    return this.apiService.put(`${API_CONSTANT.userUpdate}/${id}`, payload);
  }

  deleteUser(id: string): Observable<any> {
    return this.apiService.delete(`${API_CONSTANT.userDelete}/${id}`);
  }
}
