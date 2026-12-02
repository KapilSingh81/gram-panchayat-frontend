import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../../shared/constant/api.constant';
import { HttpService } from '../../../../shared/services/http.services.ts/http.services';

export interface VillageGramPanchayatSummary {
  id: string;
  name: string;
  blockId: string;
}

export interface VillageRecord {
  id: string;
  name: string;
  gramPanchayatId: string;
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
  createdAt: string;
  updatedAt: string;
  gramPanchayat?: VillageGramPanchayatSummary;
}

export interface VillageListResponse {
  success: boolean;
  message: string;
  data: VillageRecord[];
}

export interface VillagePayload {
  gramPanchayatId: string;
  name: string;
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

  getVillageList(gramPanchayatId: string): Observable<HttpResponse<VillageListResponse> | any> {
    const params = new HttpParams().set('gramPanchayatId', gramPanchayatId);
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
