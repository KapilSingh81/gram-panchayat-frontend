import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import {
  StateMasterService,
  StatePayload,
  StateRecord,
} from '../../service/state-master.service';

@Component({
  selector: 'app-create-state',
  imports: [CommonModule, RouterLink],
  templateUrl: './create-state.html',
  styleUrl: './create-state.scss',
})
export class CreateState implements OnInit {
  private readonly stateMasterService = inject(StateMasterService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Provided via ngx-bootstrap initialState when opened in modal
  editData?: StateRecord | string;
  stateRecord?: StateRecord;
  initialCountryId?: string;
  initialCountryLabel?: string;
  onSaved?: () => void;
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingStateId = signal<string | null>(null);
  protected readonly countryId = signal<string>(this.defaultCountryId);
  protected readonly countryLabel = signal<string>('India (IN)');
  protected readonly stateName = signal<string>('');
  protected readonly stateCode = signal<string>('');
  protected readonly status = signal<boolean>(true);
  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingStateId() !== null);

  ngOnInit(): void {
    if (this.initialCountryId) {
      this.countryId.set(this.initialCountryId);
    }
    if (this.initialCountryLabel) {
      this.countryLabel.set(this.initialCountryLabel);
    }

    const existingRecord =
      this.stateRecord || (typeof this.editData === 'object' && this.editData ? this.editData : null);
    if (existingRecord) {
      this.editingStateId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    const queryCountryId = this.route.snapshot.queryParamMap.get('countryId');
    if (queryCountryId) {
      this.countryId.set(queryCountryId);
    }

    if (!id) return;

    this.editingStateId.set(id);
    const navState = history.state?.stateRecord as StateRecord | undefined;
    if (navState && navState.id === id) {
      this.populateForm(navState);
      return;
    }

    this.fetchStateForEdit(id);
  }

  private populateForm(record: StateRecord): void {
    this.countryId.set(record.countryId || this.defaultCountryId);
    if (record.country) {
      this.countryLabel.set(`${record.country.name} (${record.country.countryCode})`);
    }
    this.stateName.set(record.stateName);
    this.stateCode.set(record.state_code ?? record.stateCode ?? record.code ?? '');
    this.status.set(record.status);
  }

  private fetchStateForEdit(id: string): void {
    this.isLoadingRecord.set(true);
    this.stateMasterService.getStateList(this.countryId()).subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const list: StateRecord[] = res?.body?.data || [];
        const match = list.find((item) => item.id === id);
        if (match) {
          this.populateForm(match);
        } else {
          this.notification.error('State record not found');
          this.closeOrNavigateBack();
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.notification.error('Failed to load state details');
      },
    });
  }

  closeOrNavigateBack(): void {
    if (this.isSubmitting()) return;
    if (this.bsModalRef) {
      this.bsModalRef.hide();
    } else {
      this.router.navigateByUrl('/user/master/state/list');
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const trimmedName = this.stateName().trim();
    const trimmedCode = this.stateCode().trim();
    if (!trimmedName) {
      this.formError.set('State name is required.');
      return;
    }

    this.formError.set(null);
    this.isSubmitting.set(true);

    const payload: StatePayload = {
      countryId: this.countryId(),
      stateName: trimmedName,
      ...(trimmedCode ? { state_code: trimmedCode } : {}),
      status: this.status(),
    };

    const editId = this.editingStateId();
    const request$ = editId
      ? this.stateMasterService.updateState(editId, payload)
      : this.stateMasterService.createState(payload);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200 || body?.code === 201) {
          this.notification.success(
            body?.message || (editId ? 'State updated successfully' : 'State created successfully'),
          );
          if (this.bsModalRef) {
            this.mapdata.emit(true);
            this.onSaved?.();
            this.bsModalRef.hide();
          } else {
            this.router.navigateByUrl('/user/master/state/list');
          }
        } else {
          const msg =
            res?.error?.message ||
            body?.message ||
            (editId ? 'Could not update state' : 'Could not create state');
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        const msg =
          err?.error?.message || (editId ? 'Failed to update state.' : 'Failed to create state.');
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
  }
}
