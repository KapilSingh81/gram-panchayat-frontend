import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface VillageBlockSummary {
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

export interface VillageGramPanchayatSummary {
  id: string;
  name: string;
  blockId: string;
  block?: VillageBlockSummary;
}

export interface VillageRecord {
  id: string;
  name: string;
  village_code?: string | null;
  villageCode?: string | null;
  code?: string | null;
  blockId?: string;
  gramPanchayatId?: string;
  malePopulation: number;
  femalePopulation: number;
  area: number;
  totalHospital: number;
  totalSchool: number;
  primarySchool: number;
  secondarySchool: number;
  totalRoads: number;
  totalShops: number;
  crops: string[];
  diseases: string[];
  status: boolean;
  is_deleted: boolean;
  geojson?: unknown;
  createdAt: string;
  updatedAt: string;
  block?: VillageBlockSummary;
  gramPanchayat?: VillageGramPanchayatSummary;
}

export interface VillageListResponse {
  success: boolean;
  message: string;
  data: VillageRecord[];
}

export interface VillageListFilters {
  blockId?: string;
  gramPanchayatId?: string;
}

export interface VillagePayload {
  blockId?: string;
  gramPanchayatId?: string;
  name: string;
  village_code?: string;
  malePopulation: number;
  femalePopulation: number;
  area: number;
  totalHospital: number;
  totalSchool: number;
  primarySchool: number;
  secondarySchool: number;
  totalRoads: number;
  totalShops: number;
  crops: string[];
  diseases: string[];
  status: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class VillageMasterService {
  private readonly apiService = inject(HttpService);

  getVillageList(
    filters: VillageListFilters | string,
  ): Observable<HttpResponse<VillageListResponse> | any> {
    const resolved = typeof filters === 'string' ? { gramPanchayatId: filters } : filters;
    let params = new HttpParams();
    if (resolved?.blockId) {
      params = params.set('blockId', resolved.blockId);
    }
    if (resolved?.gramPanchayatId) {
      params = params.set('gramPanchayatId', resolved.gramPanchayatId);
    }
    return this.apiService.get(API_CONSTANT.villageList, { params });
  }

  createVillage(payload: VillagePayload): Observable<HttpResponse<any> | any> {
    return this.apiService.post(API_CONSTANT.villageCreate, payload);
  }

  updateVillage(id: string, payload: VillagePayload): Observable<HttpResponse<any> | any> {
    return this.apiService.put(`${API_CONSTANT.villageUpdate}/${id}`, payload);
  }

  deleteVillage(id: string): Observable<HttpResponse<any> | any> {
    return this.apiService.delete(`${API_CONSTANT.villageDelete}/${id}`);
  }
}
