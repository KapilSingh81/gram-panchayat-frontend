import { CommonModule } from '@angular/common';
import { Component, computed, inject, NgZone, OnDestroy, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { AuthService } from '../../shared/services/auth-service/auth-service';
import { NotificationService } from '../../shared/services/notification-service/notificaiton';
import {
  BrowserSpeechRecognition,
  createBrowserSpeechRecognition,
  CROP_VOICE_STEPS,
  CropVoiceStep,
  isSkipCommand,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  parseSpokenCategory,
  parseSpokenCropIdentity,
  parseSpokenPackTier,
  parseSpokenQualityAndOrganic,
  parseSpokenStock,
  speakPrompt,
  stopSpeakingPrompt,
  VoiceLang,
  VoiceStepKey,
} from './crop-voice-assistant';
import {
  CROP_CATEGORY_OPTIONS,
  CROP_UNIT_OPTIONS,
  CropCategory,
  CropPriceTier,
  CropProduct,
  CropUnit,
  getCategoryLabel,
  getUnitDisplayLabel,
  QUALITY_GRADE_OPTIONS,
  QualityGrade,
  resolveCropImageUrl,
  VillagerPortalService,
} from '../services/villager-portal.service';

interface TierDraft {
  id: string;
  label: string;
  quantity: string;
  unit: CropUnit;
  price: string;
  mrp: string;
}

@Component({
  selector: 'app-villager-products',
  imports: [CommonModule, RouterLink],
  templateUrl: './villager-products.html',
  styleUrl: './villager-products.scss',
})
export class VillagerProducts implements OnInit, OnDestroy {
  private readonly portalService = inject(VillagerPortalService);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly ngZone = inject(NgZone);

  private activeRecognition: BrowserSpeechRecognition | null = null;

  protected readonly categoryOptions = CROP_CATEGORY_OPTIONS;
  protected readonly unitOptions = CROP_UNIT_OPTIONS;
  protected readonly qualityGradeOptions = QUALITY_GRADE_OPTIONS;

  protected readonly products = signal<CropProduct[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly totalItems = signal<number>(0);
  protected readonly page = signal<number>(1);
  protected readonly totalPages = signal<number>(1);

  // Filters
  protected readonly searchQuery = signal<string>('');
  protected readonly selectedCategory = signal<string>('');
  protected readonly activeFilter = signal<string>('');

  // Form Modal
  protected readonly isFormModalOpen = signal<boolean>(false);
  protected readonly editingProduct = signal<CropProduct | null>(null);
  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly formError = signal<string | null>(null);

  // Form Fields
  protected readonly cropName = signal<string>('');
  protected readonly cropCategory = signal<CropCategory>('GRAINS');
  protected readonly variety = signal<string>('');
  protected readonly description = signal<string>('');
  protected readonly qualityGrade = signal<QualityGrade>('GRADE_A');
  protected readonly isOrganic = signal<boolean>(false);
  protected readonly harvestDate = signal<string>('');
  protected readonly shelfLifeDays = signal<string>('');
  protected readonly minOrderNote = signal<string>('');
  protected readonly stockQuantity = signal<string>('100');
  protected readonly stockUnit = signal<CropUnit>('KG');
  protected readonly isActive = signal<boolean>(true);
  protected readonly villagerIdForAdmin = signal<string>('');

  protected readonly priceTiers = signal<TierDraft[]>([
    {
      id: this.newDraftId(),
      label: '5 kg',
      quantity: '5',
      unit: 'KG',
      price: '10',
      mrp: '',
    },
    {
      id: this.newDraftId(),
      label: '10 kg',
      quantity: '10',
      unit: 'KG',
      price: '20',
      mrp: '',
    },
  ]);

  protected readonly existingImages = signal<string[]>([]);
  protected readonly newImageFiles = signal<File[]>([]);
  protected readonly newImagePreviews = signal<string[]>([]);

  // Quick Stock Modal
  protected readonly stockModalProduct = signal<CropProduct | null>(null);
  protected readonly quickStockQty = signal<string>('');
  protected readonly quickStockActive = signal<boolean>(true);
  protected readonly isUpdatingStock = signal<boolean>(false);

  // Voice Q&A Wizard
  protected readonly voiceSteps = CROP_VOICE_STEPS;
  protected readonly speechRecognitionSupported = isSpeechRecognitionSupported();
  protected readonly speechSynthesisSupported = isSpeechSynthesisSupported();
  protected readonly formEntryMode = signal<'FORM' | 'VOICE'>('FORM');
  protected readonly voiceLang = signal<VoiceLang>('hi-IN');
  protected readonly voiceStepIndex = signal<number>(0);
  protected readonly voiceAutoSpeak = signal<boolean>(true);
  protected readonly isVoiceListening = signal<boolean>(false);
  protected readonly activeInlineMicField = signal<'cropName' | 'variety' | 'description' | null>(null);
  protected readonly voiceTranscript = signal<string>('');
  protected readonly voiceFeedback = signal<string | null>(null);
  protected readonly voiceError = signal<string | null>(null);

  protected readonly currentVoiceStep = computed<CropVoiceStep>(
    () => this.voiceSteps[this.voiceStepIndex()] ?? this.voiceSteps[0],
  );

  protected readonly isAdminUser = computed(
    () => this.authService.currentUserRole().trim().toLowerCase() === 'admin',
  );

  protected readonly getCategoryLabel = getCategoryLabel;
  protected readonly getUnitDisplayLabel = getUnitDisplayLabel;
  protected readonly resolveCropImageUrl = resolveCropImageUrl;

  ngOnInit(): void {
    this.loadProducts();
  }

  ngOnDestroy(): void {
    this.stopVoiceSession();
  }

  private newDraftId(): string {
    return typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  loadProducts(page = this.page()): void {
    this.isLoading.set(true);
    this.portalService
      .getProducts({
        page,
        limit: 12,
        search: this.searchQuery(),
        cropCategory: this.selectedCategory(),
        isActive: this.activeFilter(),
      })
      .subscribe({
        next: (res: any) => {
          this.isLoading.set(false);
          if (res?.body?.success) {
            const payload = res.body.data;
            this.products.set(payload?.items || payload?.data || []);
            this.totalItems.set(payload?.pagination?.total || 0);
            this.page.set(payload?.pagination?.page || 1);
            this.totalPages.set(payload?.pagination?.totalPages ?? payload?.pagination?.total_pages ?? 1);
          } else {
            this.notification.error(res?.error?.message || 'Failed to load crop products');
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          this.notification.error(err?.error?.message || 'Unable to load crop products');
        },
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadProducts(1);
  }

  openCreateModal(): void {
    this.editingProduct.set(null);
    this.formError.set(null);
    this.cropName.set('');
    this.cropCategory.set('GRAINS');
    this.variety.set('');
    this.description.set('');
    this.qualityGrade.set('GRADE_A');
    this.isOrganic.set(false);
    this.harvestDate.set('');
    this.shelfLifeDays.set('');
    this.minOrderNote.set('');
    this.stockQuantity.set('100');
    this.stockUnit.set('KG');
    this.isActive.set(true);
    this.villagerIdForAdmin.set('');
    this.priceTiers.set([
      { id: this.newDraftId(), label: '5 kg', quantity: '5', unit: 'KG', price: '10', mrp: '' },
      { id: this.newDraftId(), label: '10 kg', quantity: '10', unit: 'KG', price: '20', mrp: '' },
    ]);
    this.existingImages.set([]);
    this.clearNewImagePreviews();
    this.resetVoiceWizardState('FORM');
    this.isFormModalOpen.set(true);
  }

  openEditModal(product: CropProduct): void {
    this.editingProduct.set(product);
    this.formError.set(null);
    this.cropName.set(product.cropName || '');
    this.cropCategory.set(product.cropCategory || 'GRAINS');
    this.variety.set(product.variety || '');
    this.description.set(product.description || '');
    this.qualityGrade.set(product.qualityGrade || 'GRADE_A');
    this.isOrganic.set(Boolean(product.isOrganic));
    this.harvestDate.set(product.harvestDate || '');
    this.shelfLifeDays.set(product.shelfLifeDays ? String(product.shelfLifeDays) : '');
    this.minOrderNote.set(product.minOrderNote || '');
    this.stockQuantity.set(String(product.stockQuantity ?? 0));
    this.stockUnit.set(product.stockUnit || 'KG');
    this.isActive.set(Boolean(product.isActive));
    this.villagerIdForAdmin.set(product.villagerId || '');

    const tiers: TierDraft[] = (product.priceTiers || []).map((t: CropPriceTier) => ({
      id: t.id || this.newDraftId(),
      label: t.label || '',
      quantity: String(t.quantity),
      unit: t.unit || product.stockUnit || 'KG',
      price: String(t.price),
      mrp: t.mrp !== null && t.mrp !== undefined ? String(t.mrp) : '',
    }));
    this.priceTiers.set(
      tiers.length > 0
        ? tiers
        : [
            {
              id: this.newDraftId(),
              label: '',
              quantity: '1',
              unit: product.stockUnit || 'KG',
              price: String(product.basePricePerUnit || 10),
              mrp: '',
            },
          ],
    );
    this.existingImages.set([...(product.images || [])]);
    this.clearNewImagePreviews();
    this.resetVoiceWizardState('FORM');
    this.isFormModalOpen.set(true);
  }

  closeFormModal(): void {
    if (this.isSubmitting()) return;
    this.stopVoiceSession();
    this.clearNewImagePreviews();
    this.isFormModalOpen.set(false);
  }

  /* ------------------------ Voice Q&A Crop Assistant ------------------------ */

  private resetVoiceWizardState(mode: 'FORM' | 'VOICE'): void {
    this.stopVoiceSession();
    this.formEntryMode.set(mode);
    this.voiceStepIndex.set(0);
    this.voiceTranscript.set('');
    this.voiceFeedback.set(null);
    this.voiceError.set(null);
  }

  setFormEntryMode(mode: 'FORM' | 'VOICE'): void {
    this.stopVoiceSession();
    this.voiceError.set(null);
    this.voiceFeedback.set(null);
    this.voiceTranscript.set('');
    this.formEntryMode.set(mode);

    if (mode === 'VOICE' && this.voiceAutoSpeak()) {
      this.speakCurrentQuestion();
    }
  }

  setVoiceLang(lang: VoiceLang): void {
    if (this.voiceLang() === lang) return;
    this.stopVoiceSession();
    this.voiceLang.set(lang);
    this.voiceError.set(null);
    this.voiceFeedback.set(null);
    if (this.formEntryMode() === 'VOICE' && this.voiceAutoSpeak()) {
      this.speakCurrentQuestion();
    }
  }

  toggleVoiceAutoSpeak(): void {
    const next = !this.voiceAutoSpeak();
    this.voiceAutoSpeak.set(next);
    if (!next) {
      stopSpeakingPrompt();
    } else if (this.formEntryMode() === 'VOICE') {
      this.speakCurrentQuestion();
    }
  }

  speakCurrentQuestion(): void {
    const step = this.currentVoiceStep();
    const lang = this.voiceLang();
    const text = lang === 'hi-IN' ? step.questionHi : step.questionEn;
    speakPrompt(text, lang);
  }

  goToVoiceStep(index: number): void {
    if (index < 0 || index >= this.voiceSteps.length) return;
    this.stopVoiceSession();
    this.voiceStepIndex.set(index);
    this.voiceTranscript.set('');
    this.voiceFeedback.set(null);
    this.voiceError.set(null);
    if (this.voiceAutoSpeak()) {
      this.speakCurrentQuestion();
    }
  }

  prevVoiceStep(): void {
    if (this.voiceStepIndex() > 0) {
      this.goToVoiceStep(this.voiceStepIndex() - 1);
    }
  }

  nextVoiceStep(): void {
    if (this.voiceStepIndex() < this.voiceSteps.length - 1) {
      this.goToVoiceStep(this.voiceStepIndex() + 1);
    } else {
      this.finishVoiceWizard();
    }
  }

  skipVoiceStep(): void {
    this.nextVoiceStep();
  }

  finishVoiceWizard(): void {
    this.stopVoiceSession();
    this.formEntryMode.set('FORM');
    this.notification.success(
      this.voiceLang() === 'hi-IN'
        ? 'फसल विवरण भर दिया गया है! फोटो जोड़ें और सबमिट करें।'
        : 'Crop details filled! Review your form, add photos, and publish.',
    );
  }

  toggleVoiceStepListening(): void {
    if (this.isVoiceListening()) {
      this.stopVoiceListening();
      return;
    }
    this.startSpeechCapture((transcript) => {
      this.applySpokenStepAnswer(this.currentVoiceStep().key, transcript);
    }, null);
  }

  startInlineFieldMic(field: 'cropName' | 'variety' | 'description'): void {
    if (this.isVoiceListening() && this.activeInlineMicField() === field) {
      this.stopVoiceListening();
      return;
    }
    this.startSpeechCapture((transcript) => {
      if (field === 'cropName') {
        const parsed = parseSpokenCropIdentity(transcript);
        this.cropName.set(parsed.cropName);
        if (parsed.inferredCategory && !this.editingProduct()) {
          this.cropCategory.set(parsed.inferredCategory);
        }
      } else if (field === 'variety') {
        this.variety.set(transcript.trim());
      } else {
        const prev = this.description().trim();
        this.description.set(prev ? `${prev} ${transcript.trim()}` : transcript.trim());
      }
    }, field);
  }

  private startSpeechCapture(
    onTranscript: (transcript: string) => void,
    inlineField: 'cropName' | 'variety' | 'description' | null,
  ): void {
    this.voiceError.set(null);
    this.voiceFeedback.set(null);

    if (!this.speechRecognitionSupported) {
      this.voiceError.set(
        this.voiceLang() === 'hi-IN'
          ? 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया Google Chrome उपयोग करें या नीचे टाइप करें।'
          : 'Voice recognition is not supported in this browser. Please use Google Chrome or type manually.',
      );
      return;
    }

    this.stopVoiceSession();
    const recognition = createBrowserSpeechRecognition();
    if (!recognition) return;

    recognition.lang = this.voiceLang();
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onresult = (event: any) => {
      this.ngZone.run(() => {
        const transcript = String(event?.results?.[0]?.[0]?.transcript || '').trim();
        this.voiceTranscript.set(transcript);
        if (transcript) {
          onTranscript(transcript);
        }
      });
    };

    recognition.onerror = (event: any) => {
      this.ngZone.run(() => {
        const errCode = String(event?.error || '');
        if (errCode !== 'aborted') {
          this.voiceError.set(this.mapSpeechError(errCode));
        }
        this.isVoiceListening.set(false);
        this.activeInlineMicField.set(null);
        this.activeRecognition = null;
      });
    };

    recognition.onend = () => {
      this.ngZone.run(() => {
        this.isVoiceListening.set(false);
        this.activeInlineMicField.set(null);
        this.activeRecognition = null;
      });
    };

    try {
      this.activeRecognition = recognition;
      this.activeInlineMicField.set(inlineField);
      this.isVoiceListening.set(true);
      recognition.start();
    } catch {
      this.isVoiceListening.set(false);
      this.activeInlineMicField.set(null);
      this.activeRecognition = null;
      this.voiceError.set(
        this.voiceLang() === 'hi-IN'
          ? 'माइक्रोफोन शुरू नहीं हो सका। कृपया माइक अनुमति दें।'
          : 'Could not start microphone. Please allow microphone access.',
      );
    }
  }

  private mapSpeechError(errCode: string): string {
    const isHi = this.voiceLang() === 'hi-IN';
    switch (errCode) {
      case 'not-allowed':
      case 'service-not-allowed':
        return isHi
          ? 'माइक्रोफोन की अनुमति नहीं मिली। ब्राउज़र में माइक अनुमति चालू करें।'
          : 'Microphone permission denied. Please allow mic access in your browser.';
      case 'no-speech':
        return isHi
          ? 'कोई आवाज़ सुनाई नहीं दी। कृपया फिर से बोलें।'
          : 'No speech detected. Please tap the mic and speak clearly.';
      case 'network':
        return isHi
          ? 'नेटवर्क समस्या के कारण आवाज़ पहचानी नहीं जा सकी।'
          : 'Network error during speech recognition. Please check your connection.';
      default:
        return isHi
          ? 'आवाज़ समझने में दिक्कत हुई। कृपया दोबारा प्रयास करें या टाइप करें।'
          : 'Could not recognize speech. Please try again or type below.';
    }
  }

  private applySpokenStepAnswer(stepKey: VoiceStepKey, transcript: string): void {
    const isHi = this.voiceLang() === 'hi-IN';
    const step = this.currentVoiceStep();

    if (!step.required && isSkipCommand(transcript)) {
      this.voiceFeedback.set(isHi ? 'यह चरण छोड़ा गया।' : 'Skipped this step.');
      this.nextVoiceStep();
      return;
    }

    switch (stepKey) {
      case 'cropName': {
        const parsed = parseSpokenCropIdentity(transcript);
        this.cropName.set(parsed.cropName);
        if (parsed.inferredCategory && !this.editingProduct()) {
          this.cropCategory.set(parsed.inferredCategory);
        }
        this.voiceFeedback.set(
          isHi ? `फसल का नाम सेट हुआ: ${parsed.cropName}` : `Crop name set to: ${parsed.cropName}`,
        );
        break;
      }
      case 'cropCategory': {
        const cat = parseSpokenCategory(transcript);
        if (cat) {
          this.cropCategory.set(cat);
          this.voiceFeedback.set(
            isHi ? `श्रेणी चुनी गई: ${getCategoryLabel(cat)}` : `Category selected: ${getCategoryLabel(cat)}`,
          );
        } else {
          this.voiceError.set(
            isHi
              ? 'श्रेणी समझ नहीं आई। कृपया नीचे से चुनें या "अनाज / सब्ज़ी / फल / दाल" बोलें।'
              : 'Could not match category. Please select below or say Grains, Vegetables, Fruits, Pulses.',
          );
        }
        break;
      }
      case 'variety': {
        const cleanVariety = transcript.replace(/[।.!?]+$/g, '').trim();
        this.variety.set(cleanVariety);
        this.voiceFeedback.set(isHi ? `किस्म सेट हुई: ${cleanVariety}` : `Variety set to: ${cleanVariety}`);
        break;
      }
      case 'stock': {
        const stock = parseSpokenStock(transcript);
        if (stock.quantity) this.stockQuantity.set(stock.quantity);
        if (stock.unit) this.onStockUnitChange(stock.unit);
        if (stock.quantity || stock.unit) {
          this.voiceFeedback.set(
            isHi
              ? `स्टॉक सेट हुआ: ${this.stockQuantity()} ${getUnitDisplayLabel(this.stockUnit())}`
              : `Stock set to: ${this.stockQuantity()} ${getUnitDisplayLabel(this.stockUnit())}`,
          );
        } else {
          this.voiceError.set(
            isHi
              ? 'संख्या या इकाई समझ नहीं आई। जैसे बोलें: "500 किलो"'
              : 'Could not detect quantity or unit. Try saying "500 kilo".',
          );
        }
        break;
      }
      case 'packTier': {
        const parsed = parseSpokenPackTier(transcript);
        const targetUnit = parsed.unit ?? this.stockUnit();
        if (parsed.quantity) {
          this.updateTierField(0, 'quantity', parsed.quantity);
        }
        if (parsed.unit) {
          this.updateTierField(0, 'unit', targetUnit);
        }
        if (parsed.price) {
          this.updateTierField(0, 'price', parsed.price);
        }
        if (parsed.quantity || parsed.price) {
          const first = this.priceTiers()[0];
          this.voiceFeedback.set(
            isHi
              ? `पैक सेट हुआ: ${first.quantity} ${getUnitDisplayLabel(first.unit)} — ₹${first.price}`
              : `Pack set to: ${first.quantity} ${getUnitDisplayLabel(first.unit)} — ₹${first.price}`,
          );
        } else {
          this.voiceError.set(
            isHi
              ? 'पैक व कीमत समझ नहीं आई। जैसे बोलें: "5 किलो 200 रुपये"'
              : 'Could not detect pack size & price. Try saying "5 kilo 200 rupees".',
          );
        }
        break;
      }
      case 'qualityAndOrganic': {
        const parsed = parseSpokenQualityAndOrganic(transcript);
        if (parsed.qualityGrade) this.qualityGrade.set(parsed.qualityGrade);
        if (parsed.isOrganic !== undefined) this.isOrganic.set(parsed.isOrganic);
        if (parsed.qualityGrade || parsed.isOrganic !== undefined) {
          this.voiceFeedback.set(
            isHi
              ? `अपडेट हुआ: ${this.qualityGrade()} · ${this.isOrganic() ? 'जैविक (Organic)' : 'सामान्य'}`
              : `Updated: ${this.qualityGrade()} · ${this.isOrganic() ? 'Organic' : 'Conventional'}`,
          );
        } else {
          this.voiceError.set(
            isHi
              ? 'ग्रेड समझ नहीं आया। कृपया "ग्रेड ए", "प्रीमियम", या "जैविक" बोलें।'
              : 'Could not detect grade/organic. Try "Premium", "Grade A", or "Organic".',
          );
        }
        break;
      }
      case 'description': {
        const cleanDesc = transcript.trim();
        this.description.set(cleanDesc);
        this.voiceFeedback.set(isHi ? 'विवरण जोड़ दिया गया।' : 'Description added.');
        break;
      }
    }
  }

  stopVoiceListening(): void {
    if (this.activeRecognition) {
      try {
        this.activeRecognition.abort();
      } catch {
        // Ignore
      }
      this.activeRecognition = null;
    }
    this.isVoiceListening.set(false);
    this.activeInlineMicField.set(null);
  }

  private stopVoiceSession(): void {
    this.stopVoiceListening();
    stopSpeakingPrompt();
  }

  addTierRow(): void {
    const unit = this.stockUnit();
    this.priceTiers.update((rows) => [
      ...rows,
      {
        id: this.newDraftId(),
        label: '',
        quantity: '1',
        unit,
        price: '',
        mrp: '',
      },
    ]);
  }

  removeTierRow(index: number): void {
    if (this.priceTiers().length <= 1) return;
    this.priceTiers.update((rows) => rows.filter((_, i) => i !== index));
  }

  private isAutoGeneratedTierLabel(row: TierDraft): boolean {
    const label = row.label.trim().toLowerCase();
    if (!label) return true;
    const qty = row.quantity.trim().toLowerCase();
    const displayUnit = getUnitDisplayLabel(row.unit).toLowerCase();
    const rawUnit = row.unit.toLowerCase();
    const extraAliases: Record<string, string[]> = {
      LITER: ['liter', 'l'],
      PIECE: ['piece', 'pc'],
    };
    const candidates = new Set([displayUnit, rawUnit, ...(extraAliases[row.unit] ?? [])]);
    return Array.from(candidates).some((u) => label === `${qty} ${u}`);
  }

  private getUnitFamily(unit: CropUnit): string {
    switch (unit) {
      case 'G':
      case 'KG':
      case 'QUINTAL':
      case 'TON':
        return 'WEIGHT';
      case 'ML':
      case 'LITER':
        return 'VOLUME';
      case 'PIECE':
      case 'DOZEN':
        return 'COUNT';
      case 'BUNCH':
      default:
        return 'BUNCH';
    }
  }

  onStockUnitChange(nextUnitValue: string): void {
    const nextUnit = nextUnitValue as CropUnit;
    this.stockUnit.set(nextUnit);
    const nextFamily = this.getUnitFamily(nextUnit);

    this.priceTiers.update((rows) =>
      rows.map((row) => {
        if (this.getUnitFamily(row.unit) === nextFamily) return row;
        const shouldUpdateLabel = this.isAutoGeneratedTierLabel(row);
        return {
          ...row,
          unit: nextUnit,
          label: shouldUpdateLabel && row.quantity ? `${row.quantity} ${getUnitDisplayLabel(nextUnit)}` : row.label,
        };
      }),
    );
  }

  updateTierField(index: number, field: keyof TierDraft, value: string): void {
    this.priceTiers.update((rows) =>
      rows.map((row, i) => {
        if (i !== index) return row;
        const updated = { ...row, [field]: value } as TierDraft;
        if ((field === 'quantity' || field === 'unit') && this.isAutoGeneratedTierLabel(row)) {
          const nextQty = field === 'quantity' ? value : row.quantity;
          const nextUnit = (field === 'unit' ? value : row.unit) as CropUnit;
          updated.label = nextQty ? `${nextQty} ${getUnitDisplayLabel(nextUnit)}` : '';
        }
        return updated;
      }),
    );
  }

  onImagesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const currentTotal = this.existingImages().length + this.newImageFiles().length;
    const remainingSlots = Math.max(0, 5 - currentTotal);
    const chosen = Array.from(input.files).slice(0, remainingSlots);

    if (chosen.length === 0) {
      this.notification.warning('Maximum 5 crop photos allowed per listing');
      return;
    }

    const previews = chosen.map((file) => URL.createObjectURL(file));
    this.newImageFiles.update((prev) => [...prev, ...chosen]);
    this.newImagePreviews.update((prev) => [...prev, ...previews]);
    input.value = '';
  }

  removeExistingImage(index: number): void {
    this.existingImages.update((imgs) => imgs.filter((_, i) => i !== index));
  }

  removeNewImage(index: number): void {
    const previews = this.newImagePreviews();
    if (previews[index]) URL.revokeObjectURL(previews[index]);
    this.newImagePreviews.update((prev) => prev.filter((_, i) => i !== index));
    this.newImageFiles.update((prev) => prev.filter((_, i) => i !== index));
  }

  private clearNewImagePreviews(): void {
    this.newImagePreviews().forEach((url) => URL.revokeObjectURL(url));
    this.newImagePreviews.set([]);
    this.newImageFiles.set([]);
  }

  onSubmitProduct(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    const name = this.cropName().trim();
    if (!name) {
      this.formError.set('Crop name is required');
      return;
    }

    const qty = Number(this.stockQuantity());
    if (!Number.isFinite(qty) || qty < 0) {
      this.formError.set('Please enter a valid stock quantity (0 or more)');
      return;
    }

    if (this.isAdminUser() && !this.editingProduct() && !this.villagerIdForAdmin().trim()) {
      this.formError.set('Villager ID is required when Admin adds a crop');
      return;
    }

    const parsedTiers: CropPriceTier[] = [];
    for (let i = 0; i < this.priceTiers().length; i++) {
      const row = this.priceTiers()[i];
      const q = Number(row.quantity);
      const p = Number(row.price);
      const m = row.mrp.trim() ? Number(row.mrp) : null;
      if (!Number.isFinite(q) || q <= 0) {
        this.formError.set(`Pack quantity must be greater than 0 in row ${i + 1}`);
        return;
      }
      if (!Number.isFinite(p) || p <= 0) {
        this.formError.set(`Selling price must be greater than 0 in row ${i + 1}`);
        return;
      }
      if (m !== null && (!Number.isFinite(m) || m < p)) {
        this.formError.set(`MRP must be >= selling price in row ${i + 1}`);
        return;
      }
      parsedTiers.push({
        id: row.id,
        label: row.label.trim() || `${q} ${getUnitDisplayLabel(row.unit)}`,
        quantity: q,
        unit: row.unit,
        price: p,
        mrp: m,
      });
    }

    const formData = new FormData();
    formData.append('cropName', name);
    formData.append('cropCategory', this.cropCategory());
    formData.append('variety', this.variety().trim());
    formData.append('description', this.description().trim());
    formData.append('qualityGrade', this.qualityGrade());
    formData.append('isOrganic', String(this.isOrganic()));
    if (this.harvestDate()) formData.append('harvestDate', this.harvestDate());
    if (this.shelfLifeDays().trim()) formData.append('shelfLifeDays', this.shelfLifeDays().trim());
    if (this.minOrderNote().trim()) formData.append('minOrderNote', this.minOrderNote().trim());
    formData.append('stockQuantity', String(qty));
    formData.append('stockUnit', this.stockUnit());
    formData.append('isActive', String(this.isActive()));
    formData.append('priceTiers', JSON.stringify(parsedTiers));
    if (this.isAdminUser() && this.villagerIdForAdmin().trim()) {
      formData.append('villagerId', this.villagerIdForAdmin().trim());
    }

    if (this.editingProduct()) {
      formData.append('existingImages', JSON.stringify(this.existingImages()));
    }
    for (const file of this.newImageFiles()) {
      formData.append('images', file);
    }

    this.isSubmitting.set(true);
    const editing = this.editingProduct();
    const request$ = editing
      ? this.portalService.updateProduct(editing.id, formData)
      : this.portalService.createProduct(formData);

    request$.subscribe({
      next: (res: any) => {
        this.isSubmitting.set(false);
        if (res?.body?.success) {
          this.notification.success(
            res.body.message || (editing ? 'Crop updated successfully' : 'Crop added successfully'),
          );
          this.closeFormModal();
          this.loadProducts();
        } else {
          this.formError.set(res?.error?.message || res?.body?.message || 'Unable to save crop');
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.formError.set(err?.error?.message || 'Server error while saving crop');
      },
    });
  }

  openQuickStockModal(product: CropProduct): void {
    this.stockModalProduct.set(product);
    this.quickStockQty.set(String(product.stockQuantity ?? 0));
    this.quickStockActive.set(Boolean(product.isActive));
  }

  saveQuickStock(event: Event): void {
    event.preventDefault();
    const product = this.stockModalProduct();
    if (!product) return;

    const qty = Number(this.quickStockQty());
    if (!Number.isFinite(qty) || qty < 0) {
      this.notification.error('Please enter a valid non-negative stock quantity');
      return;
    }

    this.isUpdatingStock.set(true);
    this.portalService
      .updateStock(product.id, { stockQuantity: qty, isActive: this.quickStockActive() })
      .subscribe({
        next: (res: any) => {
          this.isUpdatingStock.set(false);
          if (res?.body?.success) {
            this.notification.success('Stock updated');
            this.stockModalProduct.set(null);
            this.loadProducts();
          } else {
            this.notification.error(res?.error?.message || 'Failed to update stock');
          }
        },
        error: (err) => {
          this.isUpdatingStock.set(false);
          this.notification.error(err?.error?.message || 'Unable to update stock');
        },
      });
  }

  async confirmDelete(product: CropProduct): Promise<void> {
    const result = await Swal.fire({
      title: `Remove ${product.cropName}?`,
      text: 'This crop will be removed from Kisan Bazaar e-commerce listings.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, Remove',
    });
    if (!result.isConfirmed) return;

    this.portalService.deleteProduct(product.id).subscribe({
      next: (res: any) => {
        if (res?.body?.success) {
          this.notification.success('Crop listing removed');
          this.loadProducts();
        } else {
          this.notification.error(res?.error?.message || 'Failed to remove crop');
        }
      },
      error: (err) => {
        this.notification.error(err?.error?.message || 'Unable to remove crop');
      },
    });
  }
}
