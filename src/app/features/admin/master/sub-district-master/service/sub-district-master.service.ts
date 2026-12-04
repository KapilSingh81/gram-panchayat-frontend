import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface SubDistrictDistrictSummary {
  id: string;
  name: string;
  stateId: string;
  district_code?: string;
}

export interface SubDistrictRecord {
  id: string;
  districtId: string;
  name: string;
  sub_district_code?: string | null;
  subDistrictCode?: string | null;
  code?: string | null;
  status: boolean;
  is_deleted: boolean;
  geojson?: unknown;
  createdAt: string;
  updatedAt: string;
  district?: SubDistrictDistrictSummary;
}

export interface SubDistrictListResponse {
  success: boolean;
  message: string;
  data: SubDistrictRecord[];
}

export interface SubDistrictPayload {
  districtId: string;
  name: string;
  sub_district_code?: string;
  status: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class SubDistrictMasterService {
  private readonly apiService = inject(HttpService);

  getSubDistrictList(
    districtId: string,
  ): Observable<HttpResponse<SubDistrictListResponse> | any> {
    const params = new HttpParams().set('districtId', districtId);
    return this.apiService.get(API_CONSTANT.subDistrictList, { params });
  }

  createSubDistrict(payload: SubDistrictPayload): Observable<HttpResponse<any> | any> {
    return this.apiService.post(API_CONSTANT.subDistrictCreate, payload);
  }

  updateSubDistrict(id: string, payload: SubDistrictPayload): Observable<HttpResponse<any> | any> {
    return this.apiService.put(`${API_CONSTANT.subDistrictUpdate}/${id}`, payload);
  }

  deleteSubDistrict(id: string): Observable<HttpResponse<any> | any> {
    return this.apiService.delete(`${API_CONSTANT.subDistrictDelete}/${id}`);
  }
}
