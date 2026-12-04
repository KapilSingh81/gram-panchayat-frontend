import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { SearchableSelect } from '../../../../shared/components/searchable-select/searchable-select';
import {
  BlockDdlItem,
  CommonService,
  DistrictDdlItem,
  GramPanchayatDdlItem,
  StateDdlItem,
  SubDistrictDdlItem,
  VillageDdlItem,
} from '../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../shared/services/notification-service/notificaiton';
import { DashboardMap } from '../../components/dashboard-map/dashboard-map';
import {
  DashboardBreakdownItem,
  DashboardLevel,
  DashboardMapSingleResponse,
  DashboardOverviewData,
  DashboardRecentUser,
  DashboardService,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
} from '../../services/dashboard.service';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, SearchableSelect, DashboardMap],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit, AfterViewInit, OnDestroy {
  private readonly dashboardService = inject(DashboardService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);

  private readonly roleChartCanvas = viewChild<ElementRef<HTMLCanvasElement>>('roleChartCanvas');
  private readonly genderChartCanvas = viewChild<ElementRef<HTMLCanvasElement>>('genderChartCanvas');
  private readonly infraChartCanvas = viewChild<ElementRef<HTMLCanvasElement>>('infraChartCanvas');

  private roleChart: Chart | null = null;
  private genderChart: Chart | null = null;
  private infraChart: Chart | null = null;
  private viewReady = false;

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  // Cascading DDL options
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly blocksDdl = signal<BlockDdlItem[]>([]);
  protected readonly gramPanchayatsDdl = signal<GramPanchayatDdlItem[]>([]);
  protected readonly villagesDdl = signal<VillageDdlItem[]>([]);

  // Active filter values
  protected readonly selectedStateId = signal<string>('');
  protected readonly selectedDistrictId = signal<string>('');
  protected readonly selectedSubDistrictId = signal<string>('');
  protected readonly selectedBlockId = signal<string>('');
  protected readonly selectedGramPanchayatId = signal<string>('');
  protected readonly selectedVillageId = signal<string>('');

  // Loading states for DDLs
  protected readonly isLoadingStates = signal<boolean>(false);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingSubDistricts = signal<boolean>(false);
  protected readonly isLoadingBlocks = signal<boolean>(false);
  protected readonly isLoadingGramPanchayats = signal<boolean>(false);
  protected readonly isLoadingVillages = signal<boolean>(false);

  // Overview & Map data states
  protected readonly overview = signal<DashboardOverviewData | null>(null);
  protected readonly isLoadingOverview = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly mapLevelOverride = signal<DashboardLevel | 'auto'>('auto');
  protected readonly customMapCollection = signal<GeoJsonFeatureCollection | null>(null);
  protected readonly isLoadingMapLayer = signal<boolean>(false);

  protected readonly breakdownSearch = signal<string>('');

  protected readonly hasAnyFilter = computed(() =>
    Boolean(
      this.selectedStateId() ||
        this.selectedDistrictId() ||
        this.selectedSubDistrictId() ||
        this.selectedBlockId() ||
        this.selectedGramPanchayatId() ||
        this.selectedVillageId(),
    ),
  );

  protected readonly activeLevel = computed<DashboardLevel>(
    () => this.overview()?.filters?.activeLevel ?? 'state',
  );

  protected readonly displayedMapCollection = computed<GeoJsonFeatureCollection | null>(() => {
    if (this.mapLevelOverride() !== 'auto') {
      return this.customMapCollection();
    }
    return this.overview()?.map?.featureCollection ?? null;
  });

  protected readonly selectedBoundary = computed<GeoJsonFeature | null>(
    () => this.overview()?.map?.selectedBoundary ?? null,
  );

  protected readonly geoCoverageLabel = computed(() => {
    const cov = this.overview()?.summary?.geoCoverage;
    const sum = this.overview()?.summary;
    if (!cov || !sum) return '';
    const subDistPart =
      sum.subDistricts !== undefined
        ? `, Sub-Districts: ${cov.subDistrictsWithGeojson ?? 0}/${sum.subDistricts}`
        : '';
    return `GeoJSON coverage — States: ${cov.statesWithGeojson}/${sum.states}, Districts: ${cov.districtsWithGeojson}/${sum.districts}${subDistPart}, Blocks: ${cov.blocksWithGeojson}/${sum.blocks}, Villages: ${cov.villagesWithGeojson}/${sum.villages}`;
  });

  protected readonly filteredBreakdown = computed<DashboardBreakdownItem[]>(() => {
    const list = this.overview()?.breakdown ?? [];
    const term = this.breakdownSearch().trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (item) =>
        item.name?.toLowerCase().includes(term) ||
        this.getEntityCode(item).toLowerCase().includes(term) ||
        item.gramPanchayatName?.toLowerCase().includes(term),
    );
  });

  protected readonly maxCropCount = computed(() =>
    Math.max(1, ...(this.overview()?.villageStats?.topCrops?.map((c) => c.villageCount) ?? [1])),
  );

  protected readonly maxDiseaseCount = computed(() =>
    Math.max(1, ...(this.overview()?.villageStats?.topDiseases?.map((d) => d.villageCount) ?? [1])),
  );

  protected readonly maxCategoryCount = computed(() =>
    Math.max(1, ...(this.overview()?.users?.villagersByCategory?.map((c) => c.count) ?? [1])),
  );

  constructor() {
    effect(() => {
      const data = this.overview();
      if (this.viewReady && data) {
        queueMicrotask(() => this.renderCharts(data));
      }
    });
  }

  ngOnInit(): void {
    this.loadStateDropdown();
    this.loadOverview();
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    const data = this.overview();
    if (data) {
      this.renderCharts(data);
    }
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  loadOverview(): void {
    this.isLoadingOverview.set(true);
    this.errorMessage.set(null);

    this.dashboardService
      .getOverview({
        stateId: this.selectedStateId() || undefined,
        districtId: this.selectedDistrictId() || undefined,
        subDistrictId: this.selectedSubDistrictId() || undefined,
        blockId: this.selectedBlockId() || undefined,
        gramPanchayatId: this.selectedGramPanchayatId() || undefined,
        villageId: this.selectedVillageId() || undefined,
        includeMap: true,
      })
      .subscribe({
        next: (res: any) => {
          this.isLoadingOverview.set(false);
          const body = res?.body;
          if (body?.success && body?.data) {
            this.overview.set(body.data as DashboardOverviewData);
            if (this.mapLevelOverride() !== 'auto') {
              this.fetchCustomMapLayer(this.mapLevelOverride() as DashboardLevel);
            }
          } else {
            const msg = res?.error?.message || body?.message || 'Unable to load dashboard data.';
            this.errorMessage.set(msg);
            this.notification.error(msg);
          }
        },
        error: (err: any) => {
          this.isLoadingOverview.set(false);
          const msg = err?.error?.message || 'Failed to load dashboard overview.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        },
      });
  }

  private fetchCustomMapLayer(level: DashboardLevel): void {
    this.isLoadingMapLayer.set(true);
    this.dashboardService
      .getMap({
        level,
        stateId: this.selectedStateId() || undefined,
        districtId: this.selectedDistrictId() || undefined,
        subDistrictId: this.selectedSubDistrictId() || undefined,
        blockId: this.selectedBlockId() || undefined,
        gramPanchayatId: this.selectedGramPanchayatId() || undefined,
        villageId: this.selectedVillageId() || undefined,
      })
      .subscribe({
        next: (res: any) => {
          this.isLoadingMapLayer.set(false);
          const data = res?.body?.data as DashboardMapSingleResponse | undefined;
          if (res?.body?.success && data?.featureCollection) {
            this.customMapCollection.set(data.featureCollection);
          } else {
            this.customMapCollection.set({ type: 'FeatureCollection', features: [] });
          }
        },
        error: () => {
          this.isLoadingMapLayer.set(false);
          this.customMapCollection.set({ type: 'FeatureCollection', features: [] });
        },
      });
  }

  onMapLevelChange(level: DashboardLevel | 'auto'): void {
    this.mapLevelOverride.set(level);
    if (level === 'auto') {
      this.customMapCollection.set(null);
      return;
    }
    this.fetchCustomMapLayer(level);
  }

  onMapFeatureSelect(feature: GeoJsonFeature): void {
    const props = feature.properties;
    const id = props?.id || feature.id;
    const level = props?.level || this.activeLevel();
    if (!id) return;

    this.mapLevelOverride.set('auto');
    this.customMapCollection.set(null);

    if (level === 'state') {
      this.onStateChange(id);
    } else if (level === 'district') {
      if (props.stateId && props.stateId !== this.selectedStateId()) {
        this.selectedStateId.set(props.stateId);
        this.loadDistrictDropdown(props.stateId);
      }
      this.onDistrictChange(id);
    } else if (this.isSubDistrictLevel(level)) {
      if (props.stateId && props.stateId !== this.selectedStateId()) {
        this.selectedStateId.set(props.stateId);
        this.loadDistrictDropdown(props.stateId);
      }
      if (props.districtId && props.districtId !== this.selectedDistrictId()) {
        this.selectedDistrictId.set(props.districtId);
        this.loadSubDistrictDropdown(props.districtId);
      }
      this.onSubDistrictChange(id);
    } else if (level === 'block') {
      if (props.stateId && props.stateId !== this.selectedStateId()) {
        this.selectedStateId.set(props.stateId);
        this.loadDistrictDropdown(props.stateId);
      }
      if (props.districtId && props.districtId !== this.selectedDistrictId()) {
        this.selectedDistrictId.set(props.districtId);
        this.loadSubDistrictDropdown(props.districtId);
      }
      if (props.subDistrictId && props.subDistrictId !== this.selectedSubDistrictId()) {
        this.selectedSubDistrictId.set(props.subDistrictId);
        this.loadBlockDropdown(props.subDistrictId);
      }
      this.onBlockChange(id);
    } else if (level === 'village') {
      if (props.stateId && props.stateId !== this.selectedStateId()) {
        this.selectedStateId.set(props.stateId);
        this.loadDistrictDropdown(props.stateId);
      }
      if (props.districtId && props.districtId !== this.selectedDistrictId()) {
        this.selectedDistrictId.set(props.districtId);
        this.loadSubDistrictDropdown(props.districtId);
      }
      if (props.subDistrictId && props.subDistrictId !== this.selectedSubDistrictId()) {
        this.selectedSubDistrictId.set(props.subDistrictId);
        this.loadBlockDropdown(props.subDistrictId);
      }
      if (props.blockId && props.blockId !== this.selectedBlockId()) {
        this.selectedBlockId.set(props.blockId);
        this.loadGramPanchayatDropdown(props.blockId);
      }
      if (props.gramPanchayatId) {
        this.selectedGramPanchayatId.set(props.gramPanchayatId);
      }
      this.onVillageChange(id);
    }
  }

  onBreakdownSelect(item: DashboardBreakdownItem): void {
    const level = this.activeLevel();
    if (level === 'state') {
      this.onStateChange(item.id);
    } else if (level === 'district') {
      this.onDistrictChange(item.id);
    } else if (this.isSubDistrictLevel(level)) {
      this.onSubDistrictChange(item.id);
    } else if (level === 'block') {
      this.onBlockChange(item.id);
    } else if (level === 'village') {
      if (item.subDistrictId && item.subDistrictId !== this.selectedSubDistrictId()) {
        this.selectedSubDistrictId.set(item.subDistrictId);
        this.loadBlockDropdown(item.subDistrictId);
      }
      if (item.blockId && item.blockId !== this.selectedBlockId()) {
        this.selectedBlockId.set(item.blockId);
        this.loadGramPanchayatDropdown(item.blockId);
        this.loadVillageDropdown({
          blockId: item.blockId,
          gramPanchayatId: item.gramPanchayatId || undefined,
        });
      }
      if (item.gramPanchayatId && item.gramPanchayatId !== this.selectedGramPanchayatId()) {
        this.selectedGramPanchayatId.set(item.gramPanchayatId);
      }
      this.onVillageChange(item.id);
    }
  }

  onStateChange(stateId: string): void {
    this.selectedStateId.set(stateId);
    this.selectedDistrictId.set('');
    this.selectedSubDistrictId.set('');
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.districtsDdl.set([]);
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.breakdownSearch.set('');
    this.mapLevelOverride.set('auto');
    this.loadDistrictDropdown(stateId);
    this.loadOverview();
  }

  onDistrictChange(districtId: string): void {
    this.selectedDistrictId.set(districtId);
    this.selectedSubDistrictId.set('');
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.breakdownSearch.set('');
    this.mapLevelOverride.set('auto');
    this.loadSubDistrictDropdown(districtId);
    this.loadOverview();
  }

  onSubDistrictChange(subDistrictId: string): void {
    this.selectedSubDistrictId.set(subDistrictId);
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.breakdownSearch.set('');
    this.mapLevelOverride.set('auto');
    this.loadBlockDropdown(subDistrictId);
    this.loadOverview();
  }

  onBlockChange(blockId: string): void {
    this.selectedBlockId.set(blockId);
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.breakdownSearch.set('');
    this.mapLevelOverride.set('auto');
    this.loadGramPanchayatDropdown(blockId);
    this.loadVillageDropdown({ blockId: blockId || undefined });
    this.loadOverview();
  }

  onGramPanchayatChange(gpId: string): void {
    this.selectedGramPanchayatId.set(gpId);
    this.selectedVillageId.set('');
    this.villagesDdl.set([]);
    this.breakdownSearch.set('');
    this.mapLevelOverride.set('auto');
    this.loadVillageDropdown({
      blockId: this.selectedBlockId() || undefined,
      gramPanchayatId: gpId || undefined,
    });
    this.loadOverview();
  }

  onVillageChange(villageId: string): void {
    this.selectedVillageId.set(villageId);
    this.breakdownSearch.set('');
    this.mapLevelOverride.set('auto');
    this.loadOverview();
  }

  clearAllFilters(): void {
    this.selectedStateId.set('');
    this.selectedDistrictId.set('');
    this.selectedSubDistrictId.set('');
    this.selectedBlockId.set('');
    this.selectedGramPanchayatId.set('');
    this.selectedVillageId.set('');
    this.districtsDdl.set([]);
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.villagesDdl.set([]);
    this.breakdownSearch.set('');
    this.mapLevelOverride.set('auto');
    this.customMapCollection.set(null);
    this.loadOverview();
  }

  drillToBreadcrumb(
    level: 'root' | 'state' | 'district' | 'subDistrict' | 'block' | 'gramPanchayat',
  ): void {
    if (level === 'root') {
      this.clearAllFilters();
    } else if (level === 'state') {
      this.onStateChange(this.selectedStateId());
    } else if (level === 'district') {
      this.onDistrictChange(this.selectedDistrictId());
    } else if (level === 'subDistrict') {
      this.onSubDistrictChange(this.selectedSubDistrictId());
    } else if (level === 'block') {
      this.onBlockChange(this.selectedBlockId());
    } else if (level === 'gramPanchayat') {
      this.onGramPanchayatChange(this.selectedGramPanchayatId());
    }
  }

  protected isSubDistrictLevel(level?: string | null): boolean {
    return level === 'subDistrict' || level === 'sub-district' || level === 'sub_district';
  }

  protected formatLevelTitle(level?: string | null): string {
    if (!level) return 'State';
    if (this.isSubDistrictLevel(level)) return 'Sub-District';
    return level.charAt(0).toUpperCase() + level.slice(1);
  }

  protected getEntityCode(item: any): string {
    if (!item || typeof item !== 'object') return '';
    return String(
      item.state_code ??
        item.stateCode ??
        item.district_code ??
        item.districtCode ??
        item.sub_district_code ??
        item.subDistrictCode ??
        item.block_code ??
        item.blockCode ??
        item.village_code ??
        item.villageCode ??
        item.code ??
        '',
    ).trim();
  }

  protected getUserLocationLabel(user: DashboardRecentUser): string {
    return (
      [
        user.village?.name,
        user.gramPanchayat?.name,
        user.block?.name,
        user.subDistrict?.name,
        user.district?.name,
        user.state?.stateName || user.state?.name,
      ]
        .filter(Boolean)
        .join(', ') || 'Portal Level'
    );
  }

  protected getRoleBadgeClass(roleName?: string): string {
    const r = (roleName || '').toLowerCase();
    if (r === 'admin') return 'gp-badge-danger';
    if (r === 'spoc') return 'gp-badge-info';
    if (r === 'stakeholder') return 'gp-badge-warning';
    return 'gp-badge-success';
  }

  private loadStateDropdown(): void {
    this.isLoadingStates.set(true);
    this.commonService.getStateDropdown(this.defaultCountryId).subscribe({
      next: (res: any) => {
        this.isLoadingStates.set(false);
        const list = res?.body?.data;
        this.statesDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingStates.set(false);
        this.statesDdl.set([]);
      },
    });
  }

  private loadDistrictDropdown(stateId: string): void {
    if (!stateId) {
      this.districtsDdl.set([]);
      return;
    }
    this.isLoadingDistricts.set(true);
    this.commonService.getDistrictDropdown(stateId).subscribe({
      next: (res: any) => {
        this.isLoadingDistricts.set(false);
        const list = res?.body?.data;
        this.districtsDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingDistricts.set(false);
        this.districtsDdl.set([]);
      },
    });
  }

  private loadSubDistrictDropdown(districtId: string): void {
    if (!districtId) {
      this.subDistrictsDdl.set([]);
      return;
    }
    this.isLoadingSubDistricts.set(true);
    this.commonService.getSubDistrictDropdown(districtId).subscribe({
      next: (res: any) => {
        this.isLoadingSubDistricts.set(false);
        const list = res?.body?.data;
        this.subDistrictsDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingSubDistricts.set(false);
        this.subDistrictsDdl.set([]);
      },
    });
  }

  private loadBlockDropdown(subDistrictId: string): void {
    if (!subDistrictId) {
      this.blocksDdl.set([]);
      return;
    }
    this.isLoadingBlocks.set(true);
    this.commonService.getBlockDropdown(subDistrictId).subscribe({
      next: (res: any) => {
        this.isLoadingBlocks.set(false);
        const list = res?.body?.data;
        this.blocksDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingBlocks.set(false);
        this.blocksDdl.set([]);
      },
    });
  }

  private loadGramPanchayatDropdown(blockId: string): void {
    if (!blockId) {
      this.gramPanchayatsDdl.set([]);
      return;
    }
    this.isLoadingGramPanchayats.set(true);
    this.commonService.getGramPanchayatDropdown(blockId).subscribe({
      next: (res: any) => {
        this.isLoadingGramPanchayats.set(false);
        const list = res?.body?.data;
        this.gramPanchayatsDdl.set(Array.isArray(list) ? list : []);
      },
      error: () => {
        this.isLoadingGramPanchayats.set(false);
        this.gramPanchayatsDdl.set([]);
      },
    });
  }

  private loadVillageDropdown(filters: { blockId?: string; gramPanchayatId?: string }): void {
    if (!filters.blockId && !filters.gramPanchayatId) {
      this.villagesDdl.set([]);
      return;
    }
    this.isLoadingVillages.set(true);
    this.commonService.getVillageDropdown(filters).subscribe({
      next: (res: any) => {
        this.isLoadingVillages.set(false);
        const list = res?.body?.data;
        this.villagesDdl.set(
          Array.isArray(list) ? list.filter((item: any) => !item.is_deleted) : [],
        );
      },
      error: () => {
        this.isLoadingVillages.set(false);
        this.villagesDdl.set([]);
      },
    });
  }

  private renderCharts(data: DashboardOverviewData): void {
    this.destroyCharts();

    const roleCanvas = this.roleChartCanvas()?.nativeElement;
    const roleCtx = roleCanvas?.getContext?.('2d');
    if (roleCtx) {
      const roles = data.users.byRole;
      this.roleChart = new Chart(roleCtx, {
        type: 'doughnut',
        data: {
          labels: ['Admins', 'SPOCs', 'Stakeholders', 'Villagers'],
          datasets: [
            {
              data: [roles.admin, roles.spoc, roles.stakeholder, roles.villager],
              backgroundColor: ['#ef4444', '#0ea5e9', '#f97316', '#15803d'],
              borderWidth: 0,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { boxWidth: 12, padding: 14, font: { size: 11 } },
            },
          },
        },
      });
    }

    const genderCanvas = this.genderChartCanvas()?.nativeElement;
    const genderCtx = genderCanvas?.getContext?.('2d');
    if (genderCtx) {
      const gender = data.users.villagersByGender;
      this.genderChart = new Chart(genderCtx, {
        type: 'bar',
        data: {
          labels: ['Male', 'Female', 'Other'],
          datasets: [
            {
              label: 'Villagers',
              data: [gender.MALE, gender.FEMALE, gender.OTHER],
              backgroundColor: ['#0284c7', '#10b981', '#f59e0b'],
              borderRadius: 8,
              barThickness: 32,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0, font: { size: 11 } } },
            x: { grid: { display: false }, ticks: { font: { size: 11 } } },
          },
        },
      });
    }

    const infraCanvas = this.infraChartCanvas()?.nativeElement;
    const infraCtx = infraCanvas?.getContext?.('2d');
    if (infraCtx) {
      const vs = data.villageStats;
      this.infraChart = new Chart(infraCtx, {
        type: 'bar',
        data: {
          labels: ['Hospitals', 'Primary Schools', 'Secondary Schools', 'Roads', 'Shops'],
          datasets: [
            {
              label: 'Count',
              data: [
                vs.totalHospital,
                vs.primarySchool,
                vs.secondarySchool,
                vs.totalRoads,
                vs.totalShops,
              ],
              backgroundColor: ['#dc2626', '#15803d', '#0f5132', '#64748b', '#d97706'],
              borderRadius: 8,
              barThickness: 28,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0, font: { size: 11 } } },
            x: { grid: { display: false }, ticks: { font: { size: 11 } } },
          },
        },
      });
    }
  }

  private destroyCharts(): void {
    this.roleChart?.destroy();
    this.roleChart = null;
    this.genderChart?.destroy();
    this.genderChart = null;
    this.infraChart?.destroy();
    this.infraChart = null;
  }
}
