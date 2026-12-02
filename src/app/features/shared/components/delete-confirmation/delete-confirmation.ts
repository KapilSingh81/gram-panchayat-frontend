import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-delete-confirmation',
  imports: [],
  templateUrl: './delete-confirmation.html',
  styleUrl: './delete-confirmation.scss',
})
export class DeleteConfirmation {
  isOpen = input<boolean>(false);
  title = input<string>('Confirm Delete');
  message = input<string>(
    'Are you sure you want to delete this record? This action cannot be undone.',
  );
  itemName = input<string>('');
  confirmText = input<string>('Yes, Delete');
  cancelText = input<string>('Cancel');
  isLoading = input<boolean>(false);

  confirmed = output<void>();
  cancelled = output<void>();

  onCancel(): void {
    if (this.isLoading()) return;
    this.cancelled.emit();
  }

  onConfirm(): void {
    if (this.isLoading()) return;
    this.confirmed.emit();
  }
}
