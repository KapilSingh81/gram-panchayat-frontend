import { CropCategory, CropUnit, QualityGrade } from '../services/villager-portal.service';

export type VoiceLang = 'hi-IN' | 'en-IN';

export type VoiceStepKey =
  | 'cropName'
  | 'cropCategory'
  | 'variety'
  | 'stock'
  | 'packTier'
  | 'qualityAndOrganic'
  | 'description';

export interface CropVoiceStep {
  key: VoiceStepKey;
  required: boolean;
  titleEn: string;
  titleHi: string;
  questionEn: string;
  questionHi: string;
  hintEn: string;
  hintHi: string;
}

export const CROP_VOICE_STEPS: CropVoiceStep[] = [
  {
    key: 'cropName',
    required: true,
    titleEn: 'Crop Name',
    titleHi: 'फसल का नाम',
    questionEn: 'What is the name of your crop or produce?',
    questionHi: 'आपकी फसल या उत्पाद का नाम क्या है?',
    hintEn: 'Say e.g. "Wheat", "Basmati Rice", "Tomatoes"',
    hintHi: 'जैसे बोलें: "गेहूँ", "चावल", "टमाटर", "Rice"',
  },
  {
    key: 'cropCategory',
    required: true,
    titleEn: 'Category',
    titleHi: 'फसल की श्रेणी',
    questionEn: 'Which category does this crop belong to? Grains, vegetables, fruits, pulses, spices, or dairy?',
    questionHi: 'यह किस श्रेणी में आता है? अनाज, सब्ज़ी, फल, दाल, मसाले, या डेयरी?',
    hintEn: 'Say e.g. "Grains", "Vegetables", "Pulses", "Spices"',
    hintHi: 'जैसे बोलें: "अनाज", "सब्ज़ी", "फल", "दाल", "मसाले"',
  },
  {
    key: 'variety',
    required: false,
    titleEn: 'Variety / Type',
    titleHi: 'किस्म / प्रकार',
    questionEn: 'What is the variety or type of this crop? You can also say skip.',
    questionHi: 'इस फसल की किस्म या प्रकार क्या है? न हो तो "छोड़ें" बोलें।',
    hintEn: 'Say e.g. "Sharbati", "Desi", "Hybrid", or "Skip"',
    hintHi: 'जैसे बोलें: "देसी", "शरबती", "हाइब्रिड", या "छोड़ें"',
  },
  {
    key: 'stock',
    required: true,
    titleEn: 'Total Stock & Unit',
    titleHi: 'कुल स्टॉक व इकाई',
    questionEn: 'How much total stock do you have and in which unit?',
    questionHi: 'आपके पास कुल कितना स्टॉक उपलब्ध है और किस इकाई में?',
    hintEn: 'Say e.g. "500 kilo", "10 quintal", "50 liter"',
    hintHi: 'जैसे बोलें: "500 किलो", "10 क्विंटल", "50 लीटर"',
  },
  {
    key: 'packTier',
    required: true,
    titleEn: 'Pack Size & Price',
    titleHi: 'पैक साइज व कीमत',
    questionEn: 'What pack size and selling price do you want to set? For example, 5 kilo for 200 rupees.',
    questionHi: 'आप किस पैक और कीमत पर बेचना चाहते हैं? जैसे: 5 किलो 200 रुपये।',
    hintEn: 'Say e.g. "5 kilo 200 rupees" or "10 kg 450"',
    hintHi: 'जैसे बोलें: "5 किलो 200 रुपये" या "10 किलो 450"',
  },
  {
    key: 'qualityAndOrganic',
    required: false,
    titleEn: 'Quality & Organic',
    titleHi: 'गुणवत्ता व जैविक',
    questionEn: 'What is the quality grade — Premium, Grade A, or Standard — and is it organic?',
    questionHi: 'गुणवत्ता ग्रेड क्या है — प्रीमियम, ग्रेड ए, या सामान्य — और क्या यह जैविक है?',
    hintEn: 'Say e.g. "Grade A organic", "Premium", or "Skip"',
    hintHi: 'जैसे बोलें: "ग्रेड ए जैविक", "प्रीमियम ऑर्गेनिक", या "छोड़ें"',
  },
  {
    key: 'description',
    required: false,
    titleEn: 'Description',
    titleHi: 'विवरण',
    questionEn: 'Tell buyers a little about freshness or farming practices, or say skip.',
    questionHi: 'फसल की ताज़गी या खेती के बारे में कुछ बताएं, या "छोड़ें" बोलें।',
    hintEn: 'Say e.g. "Fresh farm harvest, naturally grown", or "Skip"',
    hintHi: 'जैसे बोलें: "ताज़ा खेत की उपज, बिना केमिकल", या "छोड़ें"',
  },
];

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const SMALL_NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  chhah: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  gyarah: 11,
  barah: 12,
  pandrah: 15,
  bees: 20,
  pachees: 25,
  tees: 30,
  chalis: 40,
  pachas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
  'एक': 1,
  'दो': 2,
  'तीन': 3,
  'चार': 4,
  'पांच': 5,
  'पाँच': 5,
  'छह': 6,
  'छे': 6,
  'सात': 7,
  'आठ': 8,
  'नौ': 9,
  'दस': 10,
  'ग्यारह': 11,
  'बारह': 12,
  'पंद्रह': 15,
  'बीस': 20,
  'पच्चीस': 25,
  'तीस': 30,
  'चालीस': 40,
  'पचास': 50,
  'साठ': 60,
  'सत्तर': 70,
  'अस्सी': 80,
  'नब्बे': 90,
};

const MULTIPLIER_WORDS: Record<string, number> = {
  hundred: 100,
  sau: 100,
  'सौ': 100,
  thousand: 1000,
  hazaar: 1000,
  hazar: 1000,
  'हजार': 1000,
  'हज़ार': 1000,
};

const CROP_TRANSLATION_MAP: Array<{
  keywords: string[];
  label: string;
  category: CropCategory;
}> = [
  { keywords: ['चावल', 'धान', 'chawal', 'dhan', 'rice'], label: 'Rice (चावल)', category: 'GRAINS' },
  { keywords: ['गेहूं', 'गेहूँ', 'gehu', 'gehun', 'wheat'], label: 'Wheat (गेहूँ)', category: 'GRAINS' },
  { keywords: ['मक्का', 'भुट्टा', 'makka', 'maize', 'corn'], label: 'Maize / Corn (मक्का)', category: 'GRAINS' },
  { keywords: ['बाजरा', 'bajra', 'millet'], label: 'Bajra Millet (बाजरा)', category: 'GRAINS' },
  { keywords: ['ज्वार', 'jowar'], label: 'Jowar (ज्वार)', category: 'GRAINS' },
  { keywords: ['आलू', 'aloo', 'alu', 'potato'], label: 'Potato (आलू)', category: 'VEGETABLES' },
  { keywords: ['टमाटर', 'tamatar', 'tomato'], label: 'Tomato (टमाटर)', category: 'VEGETABLES' },
  { keywords: ['प्याज', 'प्याज़', 'pyaj', 'pyaz', 'onion'], label: 'Onion (प्याज)', category: 'VEGETABLES' },
  { keywords: ['गोभी', 'फूलगोभी', 'पत्तागोभी', 'gobhi', 'cauliflower'], label: 'Cauliflower (गोभी)', category: 'VEGETABLES' },
  { keywords: ['भिंडी', 'bhindi', 'okra'], label: 'Okra / Bhindi (भिंडी)', category: 'VEGETABLES' },
  { keywords: ['बैंगन', 'baingan', 'brinjal'], label: 'Brinjal (बैंगन)', category: 'VEGETABLES' },
  { keywords: ['पालक', 'palak', 'spinach'], label: 'Spinach (पालक)', category: 'VEGETABLES' },
  { keywords: ['मटर', 'matar', 'peas'], label: 'Green Peas (मटर)', category: 'VEGETABLES' },
  { keywords: ['मिर्च', 'mirch', 'chilli', 'chili'], label: 'Chilli (मिर्च)', category: 'SPICES' },
  { keywords: ['हल्दी', 'haldi', 'turmeric'], label: 'Turmeric (हल्दी)', category: 'SPICES' },
  { keywords: ['अदरक', 'adrak', 'ginger'], label: 'Ginger (अदरक)', category: 'SPICES' },
  { keywords: ['लहसुन', 'lahsun', 'garlic'], label: 'Garlic (लहसुन)', category: 'SPICES' },
  { keywords: ['धनिया', 'dhaniya', 'coriander'], label: 'Coriander (धनिया)', category: 'SPICES' },
  { keywords: ['जीरा', 'jeera', 'cumin'], label: 'Cumin (जीरा)', category: 'SPICES' },
  { keywords: ['अरहर', 'तूर', 'arhar', 'toor'], label: 'Toor Dal (अरहर दाल)', category: 'PULSES' },
  { keywords: ['मूंग', 'moong', 'mung'], label: 'Moong Dal (मूंग)', category: 'PULSES' },
  { keywords: ['चना', 'chana', 'chickpea'], label: 'Chana / Chickpea (चना)', category: 'PULSES' },
  { keywords: ['मसूर', 'masoor'], label: 'Masoor Dal (मसूर)', category: 'PULSES' },
  { keywords: ['उड़द', 'urad'], label: 'Urad Dal (उड़द)', category: 'PULSES' },
  { keywords: ['सरसों', 'sarson', 'mustard'], label: 'Mustard (सरसों)', category: 'OILSEEDS' },
  { keywords: ['सोयाबीन', 'soybean', 'soya'], label: 'Soybean (सोयाबीन)', category: 'OILSEEDS' },
  { keywords: ['मूंगफली', 'mungfali', 'peanut', 'groundnut'], label: 'Groundnut (मूंगफली)', category: 'OILSEEDS' },
  { keywords: ['आम', 'aam', 'mango'], label: 'Mango (आम)', category: 'FRUITS' },
  { keywords: ['केला', 'kela', 'banana'], label: 'Banana (केला)', category: 'FRUITS' },
  { keywords: ['सेब', 'seb', 'apple'], label: 'Apple (सेब)', category: 'FRUITS' },
  { keywords: ['अमरूद', 'amrud', 'guava'], label: 'Guava (अमरूद)', category: 'FRUITS' },
  { keywords: ['पपीता', 'papita', 'papaya'], label: 'Papaya (पपीता)', category: 'FRUITS' },
  { keywords: ['दूध', 'doodh', 'dudh', 'milk'], label: 'Fresh Milk (दूध)', category: 'DAIRY' },
  { keywords: ['घी', 'ghee'], label: 'Desi Ghee (घी)', category: 'DAIRY' },
  { keywords: ['पनीर', 'paneer'], label: 'Paneer (पनीर)', category: 'DAIRY' },
  { keywords: ['दही', 'dahi', 'curd'], label: 'Curd (दही)', category: 'DAIRY' },
  { keywords: ['खाद', 'khad', 'compost', 'manure', 'vermicompost'], label: 'Organic Manure (जैविक खाद)', category: 'ORGANIC_FERTILIZER' },
];

const CATEGORY_KEYWORDS: Array<{ category: CropCategory; keywords: string[] }> = [
  { category: 'GRAINS', keywords: ['grain', 'grains', 'cereal', 'cereals', 'अनाज', 'नाज', 'धान', 'गेहूं', 'गेहूँ', 'चावल', 'मक्का', 'बाजरा'] },
  { category: 'VEGETABLES', keywords: ['vegetable', 'vegetables', 'veggie', 'sabji', 'sabzi', 'सब्जी', 'सब्ज़ी', 'भाजी', 'तरकारी'] },
  { category: 'FRUITS', keywords: ['fruit', 'fruits', 'phal', 'fal', 'फल'] },
  { category: 'PULSES', keywords: ['pulse', 'pulses', 'lentil', 'lentils', 'dal', 'daal', 'दाल', 'दलहन'] },
  { category: 'SPICES', keywords: ['spice', 'spices', 'herb', 'herbs', 'masala', 'masale', 'मसाला', 'मसाले'] },
  { category: 'OILSEEDS', keywords: ['oilseed', 'oilseeds', 'oil', 'tilhan', 'तिलहन', 'सरसों', 'तेल'] },
  { category: 'DAIRY', keywords: ['dairy', 'milk', 'ghee', 'paneer', 'डेयरी', 'दूध', 'घी'] },
  { category: 'ORGANIC_FERTILIZER', keywords: ['fertilizer', 'manure', 'compost', 'seed', 'seeds', 'खाद', 'बीज', 'उर्वरक'] },
  { category: 'OTHER', keywords: ['other', 'अन्य', 'दूसरा'] },
];

const UNIT_KEYWORDS: Array<{ unit: CropUnit; keywords: string[] }> = [
  { unit: 'QUINTAL', keywords: ['quintal', 'kwintal', 'क्विंटल', 'कुंतल', 'कंटल'] },
  { unit: 'TON', keywords: ['ton', 'tonne', 'tons', 'टन'] },
  { unit: 'KG', keywords: ['kilogram', 'kilograms', 'kilo', 'kg', 'kgs', 'किलो', 'किलोग्राम', 'केजी'] },
  { unit: 'G', keywords: ['gram', 'grams', 'gm', 'gms', 'ग्राम'] },
  { unit: 'LITER', keywords: ['liter', 'liters', 'litre', 'litres', 'ltr', 'लीटर'] },
  { unit: 'ML', keywords: ['milliliter', 'ml', 'मिलीलीटर', 'एमएल'] },
  { unit: 'DOZEN', keywords: ['dozen', 'darjan', 'दर्जन'] },
  { unit: 'BUNCH', keywords: ['bunch', 'bunches', 'guchha', 'gaddi', 'गुच्छा', 'गड्डी'] },
  { unit: 'PIECE', keywords: ['piece', 'pieces', 'pcs', 'nag', 'पीस', 'नग'] },
];

export function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

/**
 * Extracts numeric values from text containing Arabic numerals, Devanagari digits,
 * or common Hindi/English number words (e.g., "पांच सौ" -> [500]).
 */
export function extractNumbersFromSpeech(rawText: string): number[] {
  const normalized = normalizeDigits(rawText.toLowerCase()).replace(/[,₹]/g, ' ');
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const numbers: number[] = [];

  let current = 0;
  let hasActive = false;

  const flush = () => {
    if (hasActive) {
      numbers.push(current);
      current = 0;
      hasActive = false;
    }
  };

  for (const rawToken of tokens) {
    const token = rawToken.replace(/[।.,!?]+$/g, '');
    if (!token) continue;

    if (/^\d+(\.\d+)?$/.test(token)) {
      flush();
      numbers.push(Number(token));
      continue;
    }

    const smallVal = SMALL_NUMBER_WORDS[token];
    if (smallVal !== undefined) {
      current += smallVal;
      hasActive = true;
      continue;
    }

    const multVal = MULTIPLIER_WORDS[token];
    if (multVal !== undefined) {
      current = (hasActive ? current : 1) * multVal;
      hasActive = true;
      continue;
    }

    flush();
  }

  flush();
  return numbers;
}

export function isSkipCommand(rawText: string): boolean {
  const text = rawText.trim().toLowerCase();
  if (!text) return false;
  return /^(skip|next|pass|none|छोड़ें|छोड़े|छोड़ो|छोड़ दो|आगे|आगे बढ़ें|नहीं|कुछ नहीं)$/.test(text);
}

export function parseSpokenCropIdentity(rawText: string): {
  cropName: string;
  inferredCategory?: CropCategory;
} {
  const cleaned = rawText.trim().replace(/[।.!?]+$/g, '');
  const lower = cleaned.toLowerCase();

  for (const entry of CROP_TRANSLATION_MAP) {
    if (entry.keywords.some((kw) => lower === kw || lower.includes(kw))) {
      // If user spoke a multi-word variety + crop (e.g. "Basmati Rice" or "शरबती गेहूँ"), preserve their phrase
      // while appending standard bilingual hint if purely single-keyword match.
      const isSingleKeyword = entry.keywords.some((kw) => lower === kw);
      if (isSingleKeyword) {
        return { cropName: entry.label, inferredCategory: entry.category };
      }
      const capitalized = cleaned.replace(/\b[a-z]/g, (c) => c.toUpperCase());
      return { cropName: capitalized, inferredCategory: entry.category };
    }
  }

  return {
    cropName: cleaned.replace(/\b[a-z]/g, (c) => c.toUpperCase()),
  };
}

export function parseSpokenCategory(rawText: string): CropCategory | null {
  const lower = rawText.toLowerCase();
  for (const item of CATEGORY_KEYWORDS) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return item.category;
    }
  }
  return null;
}

export function parseSpokenUnit(rawText: string): CropUnit | null {
  const lower = rawText.toLowerCase();
  for (const item of UNIT_KEYWORDS) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return item.unit;
    }
  }
  return null;
}

export function parseSpokenStock(rawText: string): {
  quantity?: string;
  unit?: CropUnit;
} {
  const numbers = extractNumbersFromSpeech(rawText);
  const unit = parseSpokenUnit(rawText) ?? undefined;
  const quantity = numbers.length > 0 && numbers[0] >= 0 ? String(numbers[0]) : undefined;
  return { quantity, unit };
}

export function parseSpokenPackTier(rawText: string): {
  quantity?: string;
  unit?: CropUnit;
  price?: string;
} {
  const numbers = extractNumbersFromSpeech(rawText);
  const unit = parseSpokenUnit(rawText) ?? undefined;

  if (numbers.length >= 2) {
    return {
      quantity: String(numbers[0]),
      unit,
      price: String(numbers[1]),
    };
  }

  if (numbers.length === 1) {
    const lower = rawText.toLowerCase();
    const mentionsMoney = /(rupee|rupees|rs|inr|रुपये|रुपए|रुपया|पैसा|पैसे)/.test(lower) && !unit;
    return mentionsMoney
      ? { price: String(numbers[0]), unit }
      : { quantity: String(numbers[0]), unit };
  }

  return { unit };
}

export function parseSpokenQualityAndOrganic(rawText: string): {
  qualityGrade?: QualityGrade;
  isOrganic?: boolean;
} {
  const lower = rawText.toLowerCase();
  let qualityGrade: QualityGrade | undefined;
  let isOrganic: boolean | undefined;

  if (/(premium|export|प्रीमियम|बेस्ट|उत्तम|अव्वल)/.test(lower)) {
    qualityGrade = 'PREMIUM';
  } else if (/(grade a|grade-a|a grade|ग्रेड ए|ए ग्रेड|फर्स्ट|बढ़िया|अच्छा)/.test(lower)) {
    qualityGrade = 'GRADE_A';
  } else if (/(standard|normal|सामान्य|स्टैंडर्ड|मध्यम)/.test(lower)) {
    qualityGrade = 'STANDARD';
  }

  if (/(non organic|not organic|नॉन ऑर्गेनिक|रासायनिक|जैविक नहीं)/.test(lower)) {
    isOrganic = false;
  } else if (/(organic|जैविक|ऑर्गेनिक|प्राकृतिक|बिना खाद|बिना केमिकल)/.test(lower)) {
    isOrganic = true;
  }

  return { qualityGrade, isOrganic };
}

export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export function createBrowserSpeechRecognition(): BrowserSpeechRecognition | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function speakPrompt(text: string, lang: VoiceLang): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    if (matched) utterance.voice = matched;

    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser speech synthesis failures safely
  }
}

export function stopSpeakingPrompt(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
