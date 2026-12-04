import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface DistrictStateSummary {
  id: string;
  stateName: string;
  countryId: string;
}

export interface DistrictRecord {
  id: string;
  stateId: string;
  name: string;
  district_code?: string | null;
  districtCode?: string | null;
  code?: string | null;
  status: boolean;
  is_deleted: boolean;
  geojson?: unknown;
  createdAt: string;
  updatedAt: string;
  state?: DistrictStateSummary;
}

export interface DistrictListResponse {
  success: boolean;
  message: string;
  data: DistrictRecord[];
}

export interface DistrictPayload {
  stateId: string;
  name: string;
  district_code?: string;
  status: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class DistrictMasterService {
  private readonly apiService = inject(HttpService);

  getDistrictList(stateId: string): Observable<HttpResponse<DistrictListResponse> | any> {
    const params = new HttpParams().set('stateId', stateId);
    return this.apiService.get(API_CONSTANT.districtList, { params });
  }

  createDistrict(payload: DistrictPayload): Observable<HttpResponse<any> | any> {
    return this.apiService.post(API_CONSTANT.districtCreate, payload);
  }

  updateDistrict(id: string, payload: DistrictPayload): Observable<HttpResponse<any> | any> {
    return this.apiService.put(`${API_CONSTANT.districtUpdate}/${id}`, payload);
  }

  deleteDistrict(id: string): Observable<HttpResponse<any> | any> {
    return this.apiService.delete(`${API_CONSTANT.districtDelete}/${id}`);
  }
}
