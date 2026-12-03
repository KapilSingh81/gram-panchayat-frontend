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

export interface BlockRecord {
  id: string;
  name: string;
  districtId: string;
  status: boolean;
  is_deleted: boolean;
  geojson?: unknown;
  createdAt: string;
  updatedAt: string;
  district?: BlockDistrictSummary;
}

export interface BlockListResponse {
  success: boolean;
  message: string;
  data: BlockRecord[];
}

export interface BlockPayload {
  districtId: string;
  name: string;
  status: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class BlockMasterService {
  private readonly apiService = inject(HttpService);

  getBlockList(districtId: string): Observable<HttpResponse<BlockListResponse> | any> {
    const params = new HttpParams().set('districtId', districtId);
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
