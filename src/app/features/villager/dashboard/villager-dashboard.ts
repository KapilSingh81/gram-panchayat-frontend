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
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import {
  CropOrder,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
  getUnitDisplayLabel,
  VillagerDashboardData,
  VillagerPortalService,
} from '../services/villager-portal.service';

Chart.register(...registerables);

@Component({
  selector: 'app-villager-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './villager-dashboard.html',
  styleUrl: './villager-dashboard.scss',
})
export class VillagerDashboard implements OnInit, AfterViewInit, OnDestroy {
  private readonly portalService = inject(VillagerPortalService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  private readonly statusChartCanvas = viewChild<ElementRef<HTMLCanvasElement>>('statusChartCanvas');
  private readonly cropRevenueCanvas = viewChild<ElementRef<HTMLCanvasElement>>('cropRevenueCanvas');

  private statusChart: Chart | null = null;
  private cropChart: Chart | null = null;
  private viewReady = false;

  protected readonly farmerName = this.authService.currentUserName;
  protected readonly dashboard = signal<VillagerDashboardData | null>(null);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly summary = computed(
    () =>
      this.dashboard()?.summary ?? {
        totalProducts: 0,
        activeProducts: 0,
        outOfStockProducts: 0,
        totalOrders: 0,
        pendingActionOrders: 0,
        inTransitOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        totalRevenue: 0,
      },
  );

  protected readonly lowStockProducts = computed(() => this.dashboard()?.lowStockProducts ?? []);
  protected readonly recentOrders = computed<CropOrder[]>(
    () => this.dashboard()?.recentOrders ?? [],
  );

  protected readonly getOrderStatusLabel = getOrderStatusLabel;
  protected readonly getOrderStatusBadgeClass = getOrderStatusBadgeClass;
  protected readonly getUnitDisplayLabel = getUnitDisplayLabel;

  constructor() {
    effect(() => {
      const data = this.dashboard();
      if (this.viewReady && data) {
        queueMicrotask(() => this.renderCharts(data));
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
      queueMicrotask(() => this.renderCharts(data));
    }
  }

  ngOnDestroy(): void {
    this.statusChart?.destroy();
    this.cropChart?.destroy();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.portalService.getDashboard().subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        if (res?.body?.success) {
          this.dashboard.set(res.body.data);
        } else {
          const msg = res?.error?.message || res?.body?.message || 'Failed to load farmer dashboard';
          this.errorMessage.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        const msg = err?.error?.message || 'Unable to connect to server';
        this.errorMessage.set(msg);
        this.notification.error(msg);
      },
    });
  }

  private renderCharts(data: VillagerDashboardData): void {
    const statusCtx = this.statusChartCanvas()?.nativeElement?.getContext('2d');
    if (statusCtx) {
      this.statusChart?.destroy();
      const nonZero = data.statusBreakdown.filter((s) => s.count > 0);
      const labels =
        nonZero.length > 0 ? nonZero.map((s) => getOrderStatusLabel(s.status)) : ['No Orders Yet'];
      const values = nonZero.length > 0 ? nonZero.map((s) => s.count) : [1];
      const colors =
        nonZero.length > 0
          ? ['#f59e0b', '#3b82f6', '#6366f1', '#0ea5e9', '#14b8a6', '#16a34a', '#ef4444']
          : ['#cbd5e1'];

      this.statusChart = new Chart(statusCtx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{ data: values, backgroundColor: colors.slice(0, values.length), borderWidth: 2 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          },
        },
      });
    }

    const cropCtx = this.cropRevenueCanvas()?.nativeElement?.getContext('2d');
    if (cropCtx) {
      this.cropChart?.destroy();
      const crops = data.topCrops || [];
      this.cropChart = new Chart(cropCtx, {
        type: 'bar',
        data: {
          labels: crops.length > 0 ? crops.map((c) => c.cropName) : ['No Sales Yet'],
          datasets: [
            {
              label: 'Revenue (₹)',
              data: crops.length > 0 ? crops.map((c) => c.revenue) : [0],
              backgroundColor: '#15803d',
              borderRadius: 8,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true },
          },
        },
      });
    }
  }
}
