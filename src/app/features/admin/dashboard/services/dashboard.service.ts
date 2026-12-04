import { HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONSTANT } from '../../../shared/constant/api.constant';
import { HttpService } from '../../../shared/services/http.services.ts/http.services';

export type DashboardLevel =
  | 'state'
  | 'district'
  | 'subDistrict'
  | 'sub-district'
  | 'sub_district'
  | 'block'
  | 'village';
export type DashboardMapLevel = DashboardLevel | 'all';

export interface DashboardFilters {
  countryId?: string | null;
  stateId?: string | null;
  districtId?: string | null;
  subDistrictId?: string | null;
  blockId?: string | null;
  gramPanchayatId?: string | null;
  villageId?: string | null;
  includeMap?: boolean;
}

export interface DashboardMapQuery extends Omit<DashboardFilters, 'includeMap'> {
  level?: DashboardMapLevel;
  limit?: number;
}

export interface DashboardBreadcrumb {
  state: {
    id: string;
    stateName: string;
    countryId: string;
    state_code?: string | null;
    stateCode?: string | null;
    code?: string | null;
  } | null;
  district: {
    id: string;
    name: string;
    stateId: string;
    district_code?: string | null;
    districtCode?: string | null;
    code?: string | null;
  } | null;
  subDistrict?: {
    id: string;
    name: string;
    districtId: string;
    sub_district_code?: string | null;
    subDistrictCode?: string | null;
    code?: string | null;
  } | null;
  block: {
    id: string;
    name: string;
    subDistrictId?: string;
    districtId?: string;
    block_code?: string | null;
    blockCode?: string | null;
    code?: string | null;
  } | null;
  gramPanchayat: { id: string; name: string; blockId: string } | null;
  village: {
    id: string;
    name: string;
    blockId?: string | null;
    gramPanchayatId?: string | null;
    village_code?: string | null;
    villageCode?: string | null;
    code?: string | null;
  } | null;
}

export interface DashboardSummary {
  countries: number;
  states: number;
  districts: number;
  subDistricts?: number;
  blocks: number;
  gramPanchayats: number;
  villages: number;
  geoCoverage: {
    statesWithGeojson: number;
    districtsWithGeojson: number;
    subDistrictsWithGeojson?: number;
    blocksWithGeojson: number;
    villagesWithGeojson: number;
  };
}

export interface DashboardUsersStats {
  total: number;
  active: number;
  inactive: number;
  byRole: {
    admin: number;
    spoc: number;
    stakeholder: number;
    villager: number;
  };
  spocByType: {
    SINGLE: number;
    MULTIPLE: number;
  };
  villagersByGender: {
    MALE: number;
    FEMALE: number;
    OTHER: number;
  };
  villagersByCategory: Array<{ category: string; count: number }>;
}

export interface DashboardTagCount {
  name: string;
  villageCount: number;
}

export interface DashboardVillageStats {
  totalMalePopulation: number;
  totalFemalePopulation: number;
  totalPopulation: number;
  totalArea: number;
  totalHospital: number;
  totalSchool: number;
  primarySchool: number;
  secondarySchool: number;
  totalRoads: number;
  totalShops: number;
  topCrops: DashboardTagCount[];
  topDiseases: DashboardTagCount[];
}

export interface DashboardBreakdownItem {
  id: string;
  name: string;
  code?: string | null;
  state_code?: string | null;
  stateCode?: string | null;
  district_code?: string | null;
  districtCode?: string | null;
  sub_district_code?: string | null;
  subDistrictCode?: string | null;
  block_code?: string | null;
  blockCode?: string | null;
  village_code?: string | null;
  villageCode?: string | null;
  districtCount?: number;
  subDistrictCount?: number;
  blockCount?: number;
  gramPanchayatCount?: number;
  villageCount?: number;
  totalPopulation?: number;
  malePopulation?: number;
  femalePopulation?: number;
  area?: number;
  totalHospital?: number;
  totalSchool?: number;
  totalRoads?: number;
  totalShops?: number;
  subDistrictId?: string | null;
  blockId?: string | null;
  gramPanchayatId?: string | null;
  gramPanchayatName?: string | null;
  hasGeojson?: boolean;
}

export interface DashboardRecentUser {
  id: string;
  fullName?: string;
  username?: string;
  email?: string;
  phoneNumber?: string;
  status: boolean;
  spocType?: 'SINGLE' | 'MULTIPLE' | null;
  createdAt?: string;
  role?: { id: string; name: string };
  state?: { id: string; stateName?: string; name?: string; state_code?: string | null };
  district?: { id: string; name: string; district_code?: string | null };
  subDistrict?: { id: string; name: string; sub_district_code?: string | null };
  block?: { id: string; name: string; block_code?: string | null };
  gramPanchayat?: { id: string; name: string };
  village?: { id: string; name: string; village_code?: string | null };
}

export interface GeoJsonGeometry {
  type: string;
  coordinates?: any;
  geometries?: GeoJsonGeometry[];
}

export interface GeoJsonFeatureProperties {
  id: string;
  name: string;
  level: DashboardLevel;
  code?: string | null;
  state_code?: string | null;
  stateCode?: string | null;
  district_code?: string | null;
  districtCode?: string | null;
  sub_district_code?: string | null;
  subDistrictCode?: string | null;
  block_code?: string | null;
  blockCode?: string | null;
  village_code?: string | null;
  villageCode?: string | null;
  stateId?: string;
  stateName?: string;
  districtId?: string;
  districtName?: string;
  subDistrictId?: string;
  subDistrictName?: string;
  blockId?: string;
  blockName?: string;
  gramPanchayatId?: string;
  gramPanchayatName?: string;
  districtCount?: number;
  subDistrictCount?: number;
  blockCount?: number;
  gramPanchayatCount?: number;
  villageCount?: number;
  malePopulation?: number;
  femalePopulation?: number;
  totalPopulation?: number;
  area?: number;
  totalHospital?: number;
  totalSchool?: number;
  totalRoads?: number;
  totalShops?: number;
  [key: string]: any;
}

export interface GeoJsonFeature {
  type: 'Feature';
  id: string;
  properties: GeoJsonFeatureProperties;
  geometry: GeoJsonGeometry | string;
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
}

export interface DashboardOverviewData {
  filters: {
    countryId: string | null;
    stateId: string | null;
    districtId: string | null;
    subDistrictId?: string | null;
    blockId: string | null;
    gramPanchayatId: string | null;
    villageId: string | null;
    activeLevel: DashboardLevel;
    breadcrumb: DashboardBreadcrumb;
  };
  summary: DashboardSummary;
  users: DashboardUsersStats;
  villageStats: DashboardVillageStats;
  breakdown: DashboardBreakdownItem[];
  recentUsers: DashboardRecentUser[];
  map?: {
    activeLevel: DashboardLevel;
    selectedBoundary: GeoJsonFeature | null;
    featureCollection: GeoJsonFeatureCollection;
  };
}

export interface DashboardMapSingleResponse {
  level: DashboardLevel;
  count: number;
  featureCollection: GeoJsonFeatureCollection;
}

export interface DashboardMapAllResponse {
  activeLevel: DashboardLevel;
  states: GeoJsonFeatureCollection;
  districts: GeoJsonFeatureCollection;
  subDistricts?: GeoJsonFeatureCollection;
  blocks: GeoJsonFeatureCollection;
  villages: GeoJsonFeatureCollection;
}

export interface DashboardApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly apiService = inject(HttpService);

  private buildFilterParams(filters: Record<string, unknown>): HttpParams {
    let params = new HttpParams();
    for (const [key, val] of Object.entries(filters)) {
      if (val !== undefined && val !== null && val !== '') {
        params = params.set(key, String(val));
      }
    }
    return params;
  }

  getOverview(
    filters: DashboardFilters = {},
  ): Observable<HttpResponse<DashboardApiResponse<DashboardOverviewData>> | any> {
    const params = this.buildFilterParams({ ...filters });
    return this.apiService.get(API_CONSTANT.dashboardOverview, { params });
  }

  getMap(
    query: DashboardMapQuery = {},
  ): Observable<
    HttpResponse<DashboardApiResponse<DashboardMapSingleResponse | DashboardMapAllResponse>> | any
  > {
    const params = this.buildFilterParams({ ...query });
    return this.apiService.get(API_CONSTANT.dashboardMap, { params });
  }
}
