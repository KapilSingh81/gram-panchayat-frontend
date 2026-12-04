import { CommonModule } from '@angular/common';
import { Component, computed, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BsModalRef } from 'ngx-bootstrap/modal';
import { SearchableSelect } from '../../../../../shared/components/searchable-select/searchable-select';
import {
  BlockDdlItem,
  CommonService,
  DistrictDdlItem,
  GramPanchayatDdlItem,
  StateDdlItem,
  SubDistrictDdlItem,
} from '../../../../../shared/services/common-services/common-service';
import { NotificationService } from '../../../../../shared/services/notification-service/notificaiton';
import {
  VillageMasterService,
  VillagePayload,
  VillageRecord,
} from '../../service/village-master.service';

@Component({
  selector: 'app-create-village',
  imports: [CommonModule, RouterLink, SearchableSelect],
  templateUrl: './create-village.html',
  styleUrl: './create-village.scss',
})
export class CreateVillage implements OnInit {
  private readonly villageService = inject(VillageMasterService);
  private readonly commonService = inject(CommonService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly bsModalRef = inject(BsModalRef, { optional: true });

  // Provided via ngx-bootstrap initialState when opened in modal
  editData?: VillageRecord | string;
  initialStateId?: string;
  initialDistrictId?: string;
  initialSubDistrictId?: string;
  initialBlockId?: string;
  initialGramPanchayatId?: string;
  stateOptions?: StateDdlItem[];
  districtOptions?: DistrictDdlItem[];
  subDistrictOptions?: SubDistrictDdlItem[];
  blockOptions?: BlockDdlItem[];
  gramPanchayatOptions?: GramPanchayatDdlItem[];
  @Output() mapdata = new EventEmitter<boolean>();

  protected readonly defaultCountryId = '44fc35db-1a9c-4687-ab6d-f1bcc34b8e54';

  protected readonly editingVillageId = signal<string | null>(null);
  protected readonly statesDdl = signal<StateDdlItem[]>([]);
  protected readonly districtsDdl = signal<DistrictDdlItem[]>([]);
  protected readonly subDistrictsDdl = signal<SubDistrictDdlItem[]>([]);
  protected readonly blocksDdl = signal<BlockDdlItem[]>([]);
  protected readonly gramPanchayatsDdl = signal<GramPanchayatDdlItem[]>([]);

  protected readonly stateId = signal<string>('');
  protected readonly districtId = signal<string>('');
  protected readonly subDistrictId = signal<string>('');
  protected readonly blockId = signal<string>('');
  protected readonly gramPanchayatId = signal<string>('');

  protected readonly villageName = signal<string>('');
  protected readonly villageCode = signal<string>('');
  protected readonly malePopulation = signal<number | string>(0);
  protected readonly femalePopulation = signal<number | string>(0);
  protected readonly area = signal<number | string>(0);
  protected readonly totalHospital = signal<number | string>(0);
  protected readonly totalSchool = signal<number | string>(0);
  protected readonly primarySchool = signal<number | string>(0);
  protected readonly secondarySchool = signal<number | string>(0);
  protected readonly totalRoads = signal<number | string>(0);
  protected readonly totalShops = signal<number | string>(0);
  protected readonly cropsText = signal<string>('');
  protected readonly diseasesText = signal<string>('');
  protected readonly status = signal<boolean>(true);

  protected readonly formError = signal<string | null>(null);
  protected readonly isLoadingDistricts = signal<boolean>(false);
  protected readonly isLoadingSubDistricts = signal<boolean>(false);
  protected readonly isLoadingBlocks = signal<boolean>(false);
  protected readonly isLoadingGramPanchayats = signal<boolean>(false);
  protected readonly isLoadingRecord = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly isModalMode = computed(() => this.bsModalRef !== null);
  protected readonly isEditMode = computed(() => this.editingVillageId() !== null);

  protected readonly parsedCrops = computed(() => this.parseCommaList(this.cropsText()));
  protected readonly parsedDiseases = computed(() => this.parseCommaList(this.diseasesText()));

  ngOnInit(): void {
    const existingRecord =
      typeof this.editData === 'object' && this.editData ? this.editData : null;

    if (this.initialStateId) this.stateId.set(this.initialStateId);
    if (this.initialDistrictId) this.districtId.set(this.initialDistrictId);
    if (this.initialSubDistrictId) {
      this.subDistrictId.set(this.initialSubDistrictId);
    } else if (existingRecord?.block?.subDistrictId || existingRecord?.gramPanchayat?.block?.subDistrictId) {
      this.subDistrictId.set(
        existingRecord.block?.subDistrictId || existingRecord.gramPanchayat?.block?.subDistrictId || '',
      );
    }
    if (this.initialBlockId) {
      this.blockId.set(this.initialBlockId);
    } else if (existingRecord?.blockId || existingRecord?.gramPanchayat?.blockId || existingRecord?.block?.id) {
      this.blockId.set(
        existingRecord.blockId || existingRecord.gramPanchayat?.blockId || existingRecord.block?.id || '',
      );
    }
    if (this.initialGramPanchayatId) {
      this.gramPanchayatId.set(this.initialGramPanchayatId);
    }

    if (this.stateOptions && this.stateOptions.length > 0) {
      this.statesDdl.set(this.stateOptions);
    } else {
      this.loadStatesDropdown();
    }

    if (this.districtOptions && this.districtOptions.length > 0) {
      this.districtsDdl.set(this.districtOptions);
    } else if (this.stateId()) {
      this.loadDistrictsDropdown(this.stateId());
    }

    if (this.subDistrictOptions && this.subDistrictOptions.length > 0) {
      this.subDistrictsDdl.set(this.subDistrictOptions);
    } else if (this.districtId()) {
      this.loadSubDistrictsDropdown(this.districtId());
    }

    if (this.blockOptions && this.blockOptions.length > 0) {
      this.blocksDdl.set(this.blockOptions);
    } else if (this.subDistrictId()) {
      this.loadBlocksDropdown(this.subDistrictId());
    }

    if (this.gramPanchayatOptions && this.gramPanchayatOptions.length > 0) {
      this.gramPanchayatsDdl.set(this.gramPanchayatOptions);
    } else if (this.blockId()) {
      this.loadGramPanchayatsDropdown(this.blockId());
    }

    if (existingRecord) {
      this.editingVillageId.set(existingRecord.id);
      this.populateForm(existingRecord);
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    const queryBlockId = this.route.snapshot.queryParamMap.get('blockId');
    if (queryBlockId) {
      this.blockId.set(queryBlockId);
    }
    const queryGpId = this.route.snapshot.queryParamMap.get('gramPanchayatId');
    if (queryGpId) {
      this.gramPanchayatId.set(queryGpId);
    }

    if (!id) return;

    this.editingVillageId.set(id);
    const navRecord = history.state?.villageRecord as VillageRecord | undefined;
    if (navRecord && navRecord.id === id) {
      this.populateForm(navRecord);
      return;
    }

    this.fetchVillageForEdit(id);
  }

  private loadStatesDropdown(): void {
    this.commonService.getStateDropdown(this.defaultCountryId).subscribe({
      next: (res: any) => {
        const list = res?.body?.data;
        if (Array.isArray(list)) {
          this.statesDdl.set(list);
        }
      },
    });
  }

  private loadDistrictsDropdown(stateId: string): void {
    if (!stateId) {
      this.districtsDdl.set([]);
      this.districtId.set('');
      this.subDistrictsDdl.set([]);
      this.subDistrictId.set('');
      this.blocksDdl.set([]);
      this.blockId.set('');
      this.gramPanchayatsDdl.set([]);
      this.gramPanchayatId.set('');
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

  private loadSubDistrictsDropdown(districtId: string): void {
    if (!districtId) {
      this.subDistrictsDdl.set([]);
      this.subDistrictId.set('');
      this.blocksDdl.set([]);
      this.blockId.set('');
      this.gramPanchayatsDdl.set([]);
      this.gramPanchayatId.set('');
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

  private loadBlocksDropdown(subDistrictId: string): void {
    if (!subDistrictId) {
      this.blocksDdl.set([]);
      this.blockId.set('');
      this.gramPanchayatsDdl.set([]);
      this.gramPanchayatId.set('');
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

  private loadGramPanchayatsDropdown(blockId: string): void {
    if (!blockId) {
      this.gramPanchayatsDdl.set([]);
      this.gramPanchayatId.set('');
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

  onStateChange(newStateId: string): void {
    this.stateId.set(newStateId);
    this.districtId.set('');
    this.subDistrictId.set('');
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.subDistrictsDdl.set([]);
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.formError.set(null);
    this.loadDistrictsDropdown(newStateId);
  }

  onDistrictChange(newDistrictId: string): void {
    this.districtId.set(newDistrictId);
    this.subDistrictId.set('');
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.blocksDdl.set([]);
    this.gramPanchayatsDdl.set([]);
    this.formError.set(null);
    this.loadSubDistrictsDropdown(newDistrictId);
  }

  onSubDistrictChange(newSubDistrictId: string): void {
    this.subDistrictId.set(newSubDistrictId);
    this.blockId.set('');
    this.gramPanchayatId.set('');
    this.gramPanchayatsDdl.set([]);
    this.formError.set(null);
    this.loadBlocksDropdown(newSubDistrictId);
  }

  onBlockChange(newBlockId: string): void {
    this.blockId.set(newBlockId);
    this.gramPanchayatId.set('');
    this.formError.set(null);
    this.loadGramPanchayatsDropdown(newBlockId);
  }

  private populateForm(record: VillageRecord): void {
    const resolvedSubDistrictId =
      record.block?.subDistrictId || record.gramPanchayat?.block?.subDistrictId || this.initialSubDistrictId || '';
    if (resolvedSubDistrictId) {
      this.subDistrictId.set(resolvedSubDistrictId);
      if (this.blocksDdl().length === 0) {
        this.loadBlocksDropdown(resolvedSubDistrictId);
      }
    }
    const resolvedBlockId =
      record.blockId || record.gramPanchayat?.blockId || record.block?.id || this.initialBlockId || '';
    if (resolvedBlockId) {
      this.blockId.set(resolvedBlockId);
      if (this.gramPanchayatsDdl().length === 0) {
        this.loadGramPanchayatsDropdown(resolvedBlockId);
      }
    }
    this.gramPanchayatId.set(record.gramPanchayatId || '');
    this.villageName.set(record.name);
    this.villageCode.set(record.village_code ?? record.villageCode ?? record.code ?? '');
    this.malePopulation.set(record.malePopulation ?? 0);
    this.femalePopulation.set(record.femalePopulation ?? 0);
    this.area.set(record.area ?? 0);
    this.totalHospital.set(record.totalHospital ?? 0);
    this.totalSchool.set(record.totalSchool ?? 0);
    this.primarySchool.set(record.primarySchool ?? 0);
    this.secondarySchool.set(record.secondarySchool ?? 0);
    this.totalRoads.set(record.totalRoads ?? 0);
    this.totalShops.set(record.totalShops ?? 0);
    this.cropsText.set(Array.isArray(record.crops) ? record.crops.join(', ') : '');
    this.diseasesText.set(Array.isArray(record.diseases) ? record.diseases.join(', ') : '');
    this.status.set(record.status);
  }

  private fetchVillageForEdit(id: string): void {
    if (!this.blockId() && !this.gramPanchayatId()) return;
    this.isLoadingRecord.set(true);
    this.villageService
      .getVillageList({
        blockId: this.blockId() || undefined,
        gramPanchayatId: this.gramPanchayatId() || undefined,
      })
      .subscribe({
      next: (res: any) => {
        this.isLoadingRecord.set(false);
        const list: VillageRecord[] = res?.body?.data || [];
        const match = list.find((item) => item.id === id);
        if (match) {
          this.populateForm(match);
        } else {
          this.notification.error('Village record not found');
          this.closeOrNavigateBack();
        }
      },
      error: () => {
        this.isLoadingRecord.set(false);
        this.notification.error('Failed to load village details');
      },
    });
  }

  private parseCommaList(raw: string): string[] {
    return raw
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  private toNumber(value: number | string): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }

  getStateOptionId(item: StateDdlItem): string {
    return item.id || item.value || '';
  }

  getStateOptionLabel(item: StateDdlItem): string {
    return item.stateName || item.name || item.label || '';
  }

  getDistrictOptionId(item: DistrictDdlItem): string {
    return item.id || item.value || '';
  }

  getDistrictOptionLabel(item: DistrictDdlItem): string {
    return item.name || item.districtName || item.label || '';
  }

  getBlockOptionId(item: BlockDdlItem): string {
    return item.id || item.value || '';
  }

  getBlockOptionLabel(item: BlockDdlItem): string {
    return item.name || item.blockName || item.label || '';
  }

  getGramPanchayatOptionId(item: GramPanchayatDdlItem): string {
    return item.id || item.value || '';
  }

  getGramPanchayatOptionLabel(item: GramPanchayatDdlItem): string {
    return item.name || item.gramPanchayatName || item.label || '';
  }

  closeOrNavigateBack(): void {
    if (this.isSubmitting()) return;
    if (this.bsModalRef) {
      this.bsModalRef.hide();
    } else {
      this.router.navigateByUrl('/user/master/village/list');
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const selectedBlockId = this.blockId().trim();
    const selectedGpId = this.gramPanchayatId().trim();
    const trimmedName = this.villageName().trim();
    const trimmedCode = this.villageCode().trim();

    if (!selectedBlockId && !selectedGpId) {
      this.formError.set('Please select a Block or Gram Panchayat.');
      return;
    }
    if (!trimmedName) {
      this.formError.set('Village name is required.');
      return;
    }

    this.formError.set(null);
    this.isSubmitting.set(true);

    const payload: VillagePayload = {
      ...(selectedBlockId ? { blockId: selectedBlockId } : {}),
      ...(selectedGpId ? { gramPanchayatId: selectedGpId } : {}),
      name: trimmedName,
      ...(trimmedCode ? { village_code: trimmedCode } : {}),
      malePopulation: this.toNumber(this.malePopulation()),
      femalePopulation: this.toNumber(this.femalePopulation()),
      area: this.toNumber(this.area()),
      totalHospital: this.toNumber(this.totalHospital()),
      totalSchool: this.toNumber(this.totalSchool()),
      primarySchool: this.toNumber(this.primarySchool()),
      secondarySchool: this.toNumber(this.secondarySchool()),
      totalRoads: this.toNumber(this.totalRoads()),
      totalShops: this.toNumber(this.totalShops()),
      crops: this.parsedCrops(),
      diseases: this.parsedDiseases(),
      status: this.status(),
    };

    const editId = this.editingVillageId();
    const request$ = editId
      ? this.villageService.updateVillage(editId, payload)
      : this.villageService.createVillage(payload);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        const body = res?.body;
        if (body?.success || body?.code === 200 || body?.code === 201) {
          this.notification.success(
            body?.message ||
              (editId ? 'Village updated successfully' : 'Village created successfully'),
          );
          if (this.bsModalRef) {
            this.mapdata.emit(true);
            this.bsModalRef.hide();
          } else {
            this.router.navigateByUrl('/user/master/village/list');
          }
        } else {
          const msg =
            res?.error?.message ||
            body?.message ||
            (editId ? 'Could not update village' : 'Could not create village');
          this.formError.set(msg);
          this.notification.error(msg);
        }
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        const msg =
          err?.error?.message ||
          (editId ? 'Failed to update village.' : 'Failed to create village.');
        this.formError.set(msg);
        this.notification.error(msg);
      },
    });
  }
}
