import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface CountrySummary {
  id: string;
  name: string;
  countryCode: string;
}

export interface StateRecord {
  id: string;
  countryId: string;
  stateName: string;
  state_code?: string | null;
  stateCode?: string | null;
  code?: string | null;
  status: boolean;
  is_deleted: boolean;
  geojson?: unknown;
  createdAt: string;
  updatedAt: string;
  country?: CountrySummary;
}

export interface StateListResponse {
  success: boolean;
  message: string;
  data: StateRecord[];
}

export interface StatePayload {
  countryId: string;
  stateName: string;
  state_code?: string;
  status: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class StateMasterService {
  private readonly apiService = inject(HttpService);

  getStateList(countryId: string): Observable<HttpResponse<StateListResponse> | any> {
    const params = new HttpParams().set('countryId', countryId);
    return this.apiService.get(API_CONSTANT.stateList, { params });
  }

  createState(payload: StatePayload): Observable<HttpResponse<any> | any> {
    return this.apiService.post(API_CONSTANT.stateCreate, payload);
  }

  updateState(id: string, payload: StatePayload): Observable<HttpResponse<any> | any> {
    return this.apiService.put(`${API_CONSTANT.stateUpdate}/${id}`, payload);
  }

  deleteState(id: string): Observable<HttpResponse<any> | any> {
    return this.apiService.delete(`${API_CONSTANT.stateDelete}/${id}`);
  }
}
