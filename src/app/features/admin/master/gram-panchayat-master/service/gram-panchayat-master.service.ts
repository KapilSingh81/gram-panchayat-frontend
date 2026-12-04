import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface GramPanchayatBlockSummary {
  id: string;
  name: string;
  subDistrictId?: string;
  districtId?: string;
  subDistrict?: {
    id: string;
    name: string;
    districtId: string;
  };
}

export interface GramPanchayatRecord {
  id: string;
  name: string;
  blockId: string;
  status: boolean;
  is_deleted: boolean;
  createdAt: string;
  updatedAt: string;
  block?: GramPanchayatBlockSummary;
}

export interface GramPanchayatListResponse {
  success: boolean;
  message: string;
  data: GramPanchayatRecord[];
}

export interface GramPanchayatPayload {
  blockId: string;
  name: string;
  status: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class GramPanchayatMasterService {
  private readonly apiService = inject(HttpService);

  getGramPanchayatList(
    blockId: string,
  ): Observable<HttpResponse<GramPanchayatListResponse> | any> {
    const params = new HttpParams().set('blockId', blockId);
    return this.apiService.get(API_CONSTANT.gramPanchayatList, { params });
  }

  createGramPanchayat(payload: GramPanchayatPayload): Observable<HttpResponse<any> | any> {
    return this.apiService.post(API_CONSTANT.gramPanchayatCreate, payload);
  }

  updateGramPanchayat(
    id: string,
    payload: GramPanchayatPayload,
  ): Observable<HttpResponse<any> | any> {
    return this.apiService.put(`${API_CONSTANT.gramPanchayatUpdate}/${id}`, payload);
  }

  deleteGramPanchayat(id: string): Observable<HttpResponse<any> | any> {
    return this.apiService.delete(`${API_CONSTANT.gramPanchayatDelete}/${id}`);
  }
}
