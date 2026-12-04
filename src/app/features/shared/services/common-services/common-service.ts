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
  state_code?: string;
  stateCode?: string;
  code?: string;
}

export interface DistrictDdlItem {
  id?: string;
  value?: string;
  name?: string;
  districtName?: string;
  label?: string;
  stateId?: string;
  district_code?: string;
  districtCode?: string;
  code?: string;
}

export interface SubDistrictDdlItem {
  id?: string;
  value?: string;
  name?: string;
  subDistrictName?: string;
  label?: string;
  districtId?: string;
  sub_district_code?: string;
  subDistrictCode?: string;
  code?: string;
}

export interface BlockDdlItem {
  id?: string;
  value?: string;
  name?: string;
  blockName?: string;
  label?: string;
  subDistrictId?: string;
  districtId?: string;
  block_code?: string;
  blockCode?: string;
  code?: string;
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
  blockId?: string;
  gramPanchayatId?: string;
  village_code?: string;
  villageCode?: string;
  code?: string;
}

export interface VillageDropdownFilters {
  blockId?: string;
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

  getSubDistrictDropdown(
    districtId: string,
  ): Observable<HttpResponse<{ success: boolean; data: SubDistrictDdlItem[] }> | any> {
    const params = new HttpParams().set('districtId', districtId);
    return this.apiService.get(API_CONSTANT.subDistrictDdl, { params });
  }

  getBlockDropdown(
    subDistrictId: string,
  ): Observable<HttpResponse<{ success: boolean; data: BlockDdlItem[] }> | any> {
    const params = new HttpParams().set('subDistrictId', subDistrictId);
    return this.apiService.get(API_CONSTANT.blockDdl, { params });
  }

  getGramPanchayatDropdown(
    blockId: string,
  ): Observable<HttpResponse<{ success: boolean; data: GramPanchayatDdlItem[] }> | any> {
    const params = new HttpParams().set('blockId', blockId);
    return this.apiService.get(API_CONSTANT.gramPanchayatDdl, { params });
  }

  getVillageDropdown(
    filters: VillageDropdownFilters | string,
  ): Observable<HttpResponse<{ success: boolean; data: VillageDdlItem[] }> | any> {
    const resolved = typeof filters === 'string' ? { gramPanchayatId: filters } : filters;
    let params = new HttpParams();
    if (resolved?.blockId) {
      params = params.set('blockId', resolved.blockId);
    }
    if (resolved?.gramPanchayatId) {
      params = params.set('gramPanchayatId', resolved.gramPanchayatId);
    }
    return this.apiService.get(API_CONSTANT.villageDdl, { params });
  }
}
