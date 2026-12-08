import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import {
  CropOrder,
  CropOrderStatus,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
  VillagerPortalService,
} from '../services/villager-portal.service';

const NEXT_STATUS_OPTIONS: Record<string, Array<{ value: CropOrderStatus; label: string }>> = {
  ORDER_PLACED: [
    { value: 'CONFIRMED', label: 'Confirm Order' },
    { value: 'PACKED', label: 'Mark as Packed' },
    { value: 'SHIPPED', label: 'Mark as Shipped' },
    { value: 'CANCELLED', label: 'Cancel Order' },
  ],
  CONFIRMED: [
    { value: 'PACKED', label: 'Mark as Packed' },
    { value: 'SHIPPED', label: 'Mark as Shipped' },
    { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { value: 'CANCELLED', label: 'Cancel Order' },
  ],
  PACKED: [
    { value: 'SHIPPED', label: 'Mark as Shipped' },
    { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { value: 'DELIVERED', label: 'Mark as Delivered' },
    { value: 'CANCELLED', label: 'Cancel Order' },
  ],
  SHIPPED: [
    { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { value: 'DELIVERED', label: 'Mark as Delivered' },
  ],
  OUT_FOR_DELIVERY: [{ value: 'DELIVERED', label: 'Mark as Delivered' }],
};

@Component({
  selector: 'app-villager-orders',
  imports: [CommonModule, RouterLink],
  templateUrl: './villager-orders.html',
  styleUrl: './villager-orders.scss',
})
export class VillagerOrders implements OnInit {
  private readonly portalService = inject(VillagerPortalService);
  private readonly notification = inject(NotificationService);

  protected readonly statusTabs: Array<{ value: string; label: string }> = [
    { value: '', label: 'All Orders' },
    { value: 'ORDER_PLACED', label: 'Order Placed (Pending)' },
    { value: 'CONFIRMED', label: 'Confirmed' },
    { value: 'PACKED', label: 'Packed' },
    { value: 'SHIPPED', label: 'Shipped' },
    { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { value: 'DELIVERED', label: 'Delivered' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  protected readonly orders = signal<CropOrder[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly page = signal<number>(1);
  protected readonly totalPages = signal<number>(1);
  protected readonly totalItems = signal<number>(0);

  protected readonly selectedStatus = signal<string>('');
  protected readonly searchQuery = signal<string>('');

  // Selected Order Detail & Update Modal
  protected readonly activeOrder = signal<CropOrder | null>(null);
  protected readonly nextStatus = signal<CropOrderStatus>('CONFIRMED');
  protected readonly statusNote = signal<string>('');
  protected readonly trackingNote = signal<string>('');
  protected readonly isUpdating = signal<boolean>(false);

  protected readonly getOrderStatusLabel = getOrderStatusLabel;
  protected readonly getOrderStatusBadgeClass = getOrderStatusBadgeClass;

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(page = this.page()): void {
    this.isLoading.set(true);
    this.portalService
      .getOrders({
        page,
        limit: 12,
        orderStatus: this.selectedStatus(),
        search: this.searchQuery(),
      })
      .subscribe({
        next: (res: any) => {
          this.isLoading.set(false);
          if (res?.body?.success) {
            const payload = res.body.data;
            this.orders.set(payload?.items || payload?.data || []);
            this.totalItems.set(payload?.pagination?.total || 0);
            this.page.set(payload?.pagination?.page || 1);
            this.totalPages.set(payload?.pagination?.totalPages ?? payload?.pagination?.total_pages ?? 1);
          } else {
            this.notification.error(res?.error?.message || 'Failed to load orders');
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          this.notification.error(err?.error?.message || 'Unable to load orders');
        },
      });
  }

  selectStatusTab(status: string): void {
    this.selectedStatus.set(status);
    this.page.set(1);
    this.loadOrders(1);
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.page.set(1);
    this.loadOrders(1);
  }

  getNextOptions(order: CropOrder): Array<{ value: CropOrderStatus; label: string }> {
    return NEXT_STATUS_OPTIONS[order.orderStatus] || [];
  }

  openOrderModal(order: CropOrder): void {
    this.activeOrder.set(order);
    const options = this.getNextOptions(order);
    this.nextStatus.set(options[0]?.value || order.orderStatus);
    this.statusNote.set('');
    this.trackingNote.set(order.trackingNote || '');
  }

  closeOrderModal(): void {
    if (this.isUpdating()) return;
    this.activeOrder.set(null);
  }

  submitStatusUpdate(event: Event): void {
    event.preventDefault();
    const order = this.activeOrder();
    if (!order) return;

    const options = this.getNextOptions(order);
    if (options.length === 0) return;

    this.isUpdating.set(true);
    this.portalService
      .updateOrderStatus(order.id, {
        orderStatus: this.nextStatus(),
        note: this.statusNote().trim() || undefined,
        trackingNote: this.trackingNote().trim() || undefined,
      })
      .subscribe({
        next: (res: any) => {
          this.isUpdating.set(false);
          if (res?.body?.success) {
            this.notification.success('Order status updated');
            const updated: CropOrder = res.body.data;
            this.activeOrder.set(updated);
            const nextOpts = this.getNextOptions(updated);
            if (nextOpts.length > 0) this.nextStatus.set(nextOpts[0].value);
            this.statusNote.set('');
            this.loadOrders();
          } else {
            this.notification.error(res?.error?.message || 'Unable to update order status');
          }
        },
        error: (err) => {
          this.isUpdating.set(false);
          this.notification.error(err?.error?.message || 'Server error while updating status');
        },
      });
  }
}
