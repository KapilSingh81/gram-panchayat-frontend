import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../constant/api.constant';
import { HttpService } from '../http.services.ts/http.services';

export interface StateDdlItem {
  id?: string;
  value?: string;
  stateName?: string;
  name?: string;
  label?: string;
  countryId?: string;
}

export interface DistrictDdlItem {
  id?: string;
  value?: string;
  name?: string;
  districtName?: string;
  label?: string;
  stateId?: string;
}

export interface BlockDdlItem {
  id?: string;
  value?: string;
  name?: string;
  blockName?: string;
  label?: string;
  districtId?: string;
}

export interface GramPanchayatDdlItem {
  id?: string;
  value?: string;
  name?: string;
  gramPanchayatName?: string;
  label?: string;
  blockId?: string;
}

export interface VillageDdlItem {
  id?: string;
  value?: string;
  name?: string;
  villageName?: string;
  label?: string;
  gramPanchayatId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CommonService {
  private readonly apiService = inject(HttpService);

  getStateDropdown(
    countryId: string,
  ): Observable<HttpResponse<{ success: boolean; data: StateDdlItem[] }> | any> {
    const params = new HttpParams().set('countryId', countryId);
    return this.apiService.get(API_CONSTANT.stateDdl, { params });
  }

  getDistrictDropdown(
    stateId: string,
  ): Observable<HttpResponse<{ success: boolean; data: DistrictDdlItem[] }> | any> {
    const params = new HttpParams().set('stateId', stateId);
    return this.apiService.get(API_CONSTANT.districtDdl, { params });
  }

  getBlockDropdown(
    districtId: string,
  ): Observable<HttpResponse<{ success: boolean; data: BlockDdlItem[] }> | any> {
    const params = new HttpParams().set('districtId', districtId);
    return this.apiService.get(API_CONSTANT.blockDdl, { params });
  }

  getGramPanchayatDropdown(
    blockId: string,
  ): Observable<HttpResponse<{ success: boolean; data: GramPanchayatDdlItem[] }> | any> {
    const params = new HttpParams().set('blockId', blockId);
    return this.apiService.get(API_CONSTANT.gramPanchayatDdl, { params });
  }

  getVillageDropdown(
    gramPanchayatId: string,
  ): Observable<HttpResponse<{ success: boolean; data: VillageDdlItem[] }> | any> {
    const params = new HttpParams().set('gramPanchayatId', gramPanchayatId);
    return this.apiService.get(API_CONSTANT.villageList, { params });
  }
}
