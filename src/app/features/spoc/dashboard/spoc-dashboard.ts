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
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { SearchableSelect } from '../../shared/components/searchable-select/searchable-select';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import {
  getIssueCategoryName,
  getIssueStatusBadgeClass,
  getIssueStatusLabel,
  getIssueVillagerCode,
  getIssueVillagerName,
  getIssueVillageName,
  ServiceIssueRecord,
  SpocAssignedVillage,
  SpocDashboardData,
  SpocService,
  SpocServiceCategory,
} from '../services/spoc.service';

Chart.register(...registerables);

@Component({
  selector: 'app-spoc-dashboard',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './spoc-dashboard.html',
  styleUrl: './spoc-dashboard.scss',
})
export class SpocDashboard implements OnInit, AfterViewInit, OnDestroy {
  private readonly spocService = inject(SpocService);
  private readonly notification = inject(NotificationService);

  private readonly serviceChartCanvas = viewChild<ElementRef<HTMLCanvasElement>>(
    'serviceChartCanvas',
  );
  private readonly statusSummaryCanvas = viewChild<ElementRef<HTMLCanvasElement>>(
    'statusSummaryCanvas',
  );

  private serviceBarChart: Chart | null = null;
  private statusDoughnutChart: Chart | null = null;
  private viewReady = false;

  // Dashboard data & state
  protected readonly dashboard = signal<SpocDashboardData | null>(null);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  // Cached dropdown options from initial unfiltered load
  protected readonly assignedVillages = signal<SpocAssignedVillage[]>([]);
  protected readonly categoryOptions = signal<Array<{ id: string; name: string }>>([]);

  // Filters
  protected readonly selectedVillageId = signal<string>('');
  protected readonly selectedCategoryId = signal<string>('');
  protected readonly fromDate = signal<string>('');
  protected readonly toDate = signal<string>('');
  protected readonly isStackedChart = signal<boolean>(false);

  protected readonly hasAnyFilter = computed(() =>
    Boolean(
      this.selectedVillageId() ||
        this.selectedCategoryId() ||
        this.fromDate() ||
        this.toDate(),
    ),
  );

  protected readonly summary = computed(
    () =>
      this.dashboard()?.summary ?? {
        total: 0,
        pending: 0,
        completed: 0,
        cancelled: 0,
        totalVillagers: 0,
        assignedVillagesCount: 0,
      },
  );

  protected readonly serviceChartRows = computed<SpocServiceCategory[]>(
    () => this.dashboard()?.serviceChart ?? [],
  );

  protected readonly latestServices = computed<ServiceIssueRecord[]>(
    () => this.dashboard()?.latestServices ?? [],
  );

  protected readonly getCategoryName = getIssueCategoryName;
  protected readonly getVillagerName = getIssueVillagerName;
  protected readonly getVillagerCode = getIssueVillagerCode;
  protected readonly getVillageName = getIssueVillageName;
  protected readonly getStatusLabel = getIssueStatusLabel;
  protected readonly getStatusBadgeClass = getIssueStatusBadgeClass;

  constructor() {
    effect(() => {
      const data = this.dashboard();
      const stacked = this.isStackedChart();
      if (this.viewReady && data) {
        queueMicrotask(() => this.renderCharts(data, stacked));
      }
    });
  }

  ngOnInit(): void {
    this.loadDashboard();
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    const data = this.dashboard();
    if (data) {
      this.renderCharts(data, this.isStackedChart());
    }
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.spocService
      .getSpocDashboard({
        villageId: this.selectedVillageId() || undefined,
        categoryId: this.selectedCategoryId() || undefined,
        fromDate: this.fromDate() || undefined,
        toDate: this.toDate() || undefined,
      })
      .subscribe({
        next: (res: any) => {
          this.isLoading.set(false);
          const body = res?.body;
          if (body?.success && body?.data) {
            const data = body.data as SpocDashboardData;
            this.dashboard.set(data);

            if (Array.isArray(data.assignedVillages) && data.assignedVillages.length > 0) {
              this.assignedVillages.set(data.assignedVillages);
            }

            if (
              !this.selectedCategoryId() &&
              Array.isArray(data.serviceChart) &&
              data.serviceChart.length > 0
            ) {
              this.categoryOptions.set(
                data.serviceChart.map((row) => ({
                  id: row.categoryId,
                  name: row.serviceName,
                })),
              );
            }
          } else {
            const msg = res?.error?.message || body?.message || 'Unable to load SPOC dashboard.';
            this.errorMessage.set(msg);
            this.notification.error(msg);
          }
        },
        error: (err: any) => {
          this.isLoading.set(false);
          const msg = err?.error?.message || 'Failed to load SPOC dashboard.';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        },
      });
  }

  onVillageChange(villageId: string): void {
    this.selectedVillageId.set(villageId);
    this.loadDashboard();
  }

  onCategoryChange(categoryId: string): void {
    this.selectedCategoryId.set(categoryId);
    this.loadDashboard();
  }

  onFromDateChange(value: string): void {
    this.fromDate.set(value);
    this.loadDashboard();
  }

  onToDateChange(value: string): void {
    this.toDate.set(value);
    this.loadDashboard();
  }

  toggleChartMode(stacked: boolean): void {
    this.isStackedChart.set(stacked);
  }

  clearFilters(): void {
    this.selectedVillageId.set('');
    this.selectedCategoryId.set('');
    this.fromDate.set('');
    this.toDate.set('');
    this.loadDashboard();
  }

  private renderCharts(data: SpocDashboardData, stacked: boolean): void {
    this.destroyCharts();

    const serviceCanvas = this.serviceChartCanvas()?.nativeElement;
    const serviceCtx = serviceCanvas?.getContext?.('2d');
    const chartRows = data.serviceChart ?? [];

    if (serviceCtx && chartRows.length > 0) {
      this.serviceBarChart = new Chart(serviceCtx, {
        type: 'bar',
        data: {
          labels: chartRows.map((row) => row.serviceName),
          datasets: [
            {
              label: 'Open (Pending)',
              data: chartRows.map((row) => row.open),
              backgroundColor: '#f59e0b',
              borderRadius: 6,
              maxBarThickness: 28,
            },
            {
              label: 'Close (Completed)',
              data: chartRows.map((row) => row.close),
              backgroundColor: '#15803d',
              borderRadius: 6,
              maxBarThickness: 28,
            },
            {
              label: 'Cancel (Cancelled)',
              data: chartRows.map((row) => row.cancel),
              backgroundColor: '#ef4444',
              borderRadius: 6,
              maxBarThickness: 28,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: 'index',
            intersect: false,
          },
          plugins: {
            legend: {
              position: 'top',
              labels: { boxWidth: 12, padding: 14, font: { size: 11 } },
            },
          },
          scales: {
            x: {
              stacked,
              grid: { display: false },
              ticks: { font: { size: 11 } },
            },
            y: {
              stacked,
              beginAtZero: true,
              ticks: { precision: 0, font: { size: 11 } },
            },
          },
        },
      });
    }

    const statusCanvas = this.statusSummaryCanvas()?.nativeElement;
    const statusCtx = statusCanvas?.getContext?.('2d');
    if (statusCtx) {
      const sum = data.summary;
      const hasValues = sum.pending > 0 || sum.completed > 0 || sum.cancelled > 0;
      this.statusDoughnutChart = new Chart(statusCtx, {
        type: 'doughnut',
        data: {
          labels: hasValues
            ? ['Open (Pending)', 'Close (Completed)', 'Cancel (Cancelled)']
            : ['No Service Requests'],
          datasets: [
            {
              data: hasValues ? [sum.pending, sum.completed, sum.cancelled] : [1],
              backgroundColor: hasValues ? ['#f59e0b', '#15803d', '#ef4444'] : ['#cbd5e1'],
              borderWidth: 0,
              hoverOffset: hasValues ? 6 : 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { boxWidth: 12, padding: 14, font: { size: 11 } },
            },
          },
        },
      });
    }
  }

  private destroyCharts(): void {
    this.serviceBarChart?.destroy();
    this.serviceBarChart = null;
    this.statusDoughnutChart?.destroy();
    this.statusDoughnutChart = null;
  }
}
