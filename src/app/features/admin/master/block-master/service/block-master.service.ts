import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface BlockDistrictSummary {
  id: string;
  name: string;
  stateId: string;
}

export interface BlockSubDistrictSummary {
  id: string;
  name: string;
  districtId: string;
  sub_district_code?: string;
  district?: BlockDistrictSummary;
}

export interface BlockRecord {
  id: string;
  name: string;
  subDistrictId: string;
  districtId?: string;
  block_code?: string | null;
  blockCode?: string | null;
  code?: string | null;
  status: boolean;
  is_deleted: boolean;
  geojson?: unknown;
  createdAt: string;
  updatedAt: string;
  subDistrict?: BlockSubDistrictSummary;
  district?: BlockDistrictSummary;
}

export interface BlockListResponse {
  success: boolean;
  message: string;
  data: BlockRecord[];
}

export interface BlockPayload {
  subDistrictId: string;
  name: string;
  block_code?: string;
  status: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class BlockMasterService {
  private readonly apiService = inject(HttpService);

  getBlockList(subDistrictId: string): Observable<HttpResponse<BlockListResponse> | any> {
    const params = new HttpParams().set('subDistrictId', subDistrictId);
    return this.apiService.get(API_CONSTANT.blockList, { params });
  }

  createBlock(payload: BlockPayload): Observable<HttpResponse<any> | any> {
    return this.apiService.post(API_CONSTANT.blockCreate, payload);
  }

  updateBlock(id: string, payload: BlockPayload): Observable<HttpResponse<any> | any> {
    return this.apiService.put(`${API_CONSTANT.blockUpdate}/${id}`, payload);
  }

  deleteBlock(id: string): Observable<HttpResponse<any> | any> {
    return this.apiService.delete(`${API_CONSTANT.blockDelete}/${id}`);
  }
}
