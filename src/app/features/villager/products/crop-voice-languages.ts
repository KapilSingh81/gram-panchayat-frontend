import { CropCategory, CropUnit, QualityGrade } from '../services/villager-portal.service';

export type VoiceLang =
  | 'hi-IN'
  | 'en-IN'
  | 'kn-IN'
  | 'ml-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'mr-IN'
  | 'gu-IN'
  | 'bn-IN'
  | 'pa-IN'
  | 'or-IN';

export type VoiceStepKey =
  | 'cropName'
  | 'cropCategory'
  | 'variety'
  | 'stock'
  | 'packTier'
  | 'qualityAndOrganic'
  | 'description';

export interface VoiceLanguageOption {
  code: VoiceLang;
  nativeName: string;
  englishName: string;
}

export const VOICE_LANGUAGE_OPTIONS: VoiceLanguageOption[] = [
  { code: 'hi-IN', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'en-IN', nativeName: 'English', englishName: 'English' },
  { code: 'kn-IN', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada' },
  { code: 'ml-IN', nativeName: 'മലയാളം', englishName: 'Malayalam' },
  { code: 'ta-IN', nativeName: 'தமிழ்', englishName: 'Tamil' },
  { code: 'te-IN', nativeName: 'తెలుగు', englishName: 'Telugu' },
  { code: 'mr-IN', nativeName: 'मराठी', englishName: 'Marathi' },
  { code: 'gu-IN', nativeName: 'ગુજરાતી', englishName: 'Gujarati' },
  { code: 'bn-IN', nativeName: 'বাংলা', englishName: 'Bengali' },
  { code: 'pa-IN', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi' },
  { code: 'or-IN', nativeName: 'ଓଡ଼ିଆ', englishName: 'Odia' },
];

export interface VoiceLocalePack {
  greeting: string;
  questions: Record<VoiceStepKey, { question: string; hint: string }>;
  ui: {
    chooseLanguage: string;
    restartChat: string;
    autoSpeakOn: string;
    autoSpeakOff: string;
    tapMic: string;
    listening: string;
    inputPlaceholder: string;
    send: string;
    skip: string;
    skipped: string;
    unsupportedMic: string;
    noLocalTtsVoice: string;
    reviewAndPhotos: string;
    publishNow: string;
    listenSummary: string;
    summaryTitle: string;
    summarySpeechIntro: string;
    summaryCompletePrompt: string;
    confirmedPrefix: string;
    notProvided: string;
    organicYes: string;
    organicNo: string;
  };
  errors: {
    cropNameRequired: string;
    categoryUnrecognized: string;
    stockUnrecognized: string;
    packUnrecognized: string;
    qualityUnrecognized: string;
    micDenied: string;
    noSpeech: string;
    network: string;
    genericSpeech: string;
  };
  summaryLabels: {
    cropName: string;
    category: string;
    variety: string;
    stock: string;
    packTier: string;
    quality: string;
    organic: string;
    description: string;
  };
  categories: Record<CropCategory, string>;
  units: Record<CropUnit, string>;
  grades: Record<QualityGrade, string>;
}

const EN_PACK: VoiceLocalePack = {
  greeting: 'Namaste! Let us add your crop step by step through voice chat.',
  questions: {
    cropName: {
      question: 'What is the name of your crop or produce?',
      hint: 'Say e.g. "Wheat", "Basmati Rice", "Tomatoes"',
    },
    cropCategory: {
      question: 'Which category does this crop belong to? Grains, vegetables, fruits, pulses, spices, or dairy?',
      hint: 'Tap a category below or speak its name',
    },
    variety: {
      question: 'What is the variety or type of this crop? You can also say or tap Skip.',
      hint: 'Say e.g. "Sharbati", "Desi", "Hybrid", or "Skip"',
    },
    stock: {
      question: 'How much total stock do you have and in which unit?',
      hint: 'Say e.g. "500 kilo", "10 quintal", "50 liter"',
    },
    packTier: {
      question: 'What pack size and selling price do you want to set? For example, 5 kilo 200 rupees.',
      hint: 'Say e.g. "5 kilo 200 rupees" or "10 kg 450"',
    },
    qualityAndOrganic: {
      question: 'What is the quality grade — Premium, Grade A, or Standard — and is it organic?',
      hint: 'Say e.g. "Grade A organic", "Premium", or "Skip"',
    },
    description: {
      question: 'Tell buyers a little about freshness or farming practices, or tap Skip.',
      hint: 'Say e.g. "Fresh farm harvest, naturally grown", or "Skip"',
    },
  },
  ui: {
    chooseLanguage: 'Language',
    restartChat: 'Restart Chat',
    autoSpeakOn: 'Voice ON',
    autoSpeakOff: 'Voice OFF',
    tapMic: 'Tap mic to speak',
    listening: 'Listening... speak now',
    inputPlaceholder: 'Or type your answer here...',
    send: 'Send',
    skip: 'Skip',
    skipped: 'Skipped',
    unsupportedMic: 'Voice mic is not supported in this browser (use Google Chrome). You can still type or tap options below.',
    noLocalTtsVoice: 'Note: Your device does not have a built-in voice pack installed for this language, so speech audio may be silent. Text & mic chat will still work.',
    reviewAndPhotos: 'Add Photos & Edit Form',
    publishNow: 'Publish Crop Now',
    listenSummary: 'Listen Summary',
    summaryTitle: 'Your Crop Details Summary',
    summarySpeechIntro: 'All details are ready. Here is your crop summary:',
    summaryCompletePrompt: 'All questions are complete! Review your crop details below and add photos or publish.',
    confirmedPrefix: 'Saved',
    notProvided: 'Not specified',
    organicYes: 'Yes (Organic)',
    organicNo: 'No',
  },
  errors: {
    cropNameRequired: 'Please tell or type the crop name.',
    categoryUnrecognized: 'Could not recognize the category. Please say or select Grains, Vegetables, Fruits, Pulses, Spices, or Dairy.',
    stockUnrecognized: 'Please mention a quantity and unit, for example "500 kilo" or "10 quintal".',
    packUnrecognized: 'Please mention both pack quantity and price, for example "5 kilo 200 rupees".',
    qualityUnrecognized: 'Please say Premium, Grade A, Standard, Organic, or tap Skip.',
    micDenied: 'Microphone permission denied. Please allow mic access in your browser.',
    noSpeech: 'No speech detected. Please tap the mic and speak clearly.',
    network: 'Network error during speech recognition. Please check your connection.',
    genericSpeech: 'Could not recognize speech. Please try again or type your answer.',
  },
  summaryLabels: {
    cropName: 'Crop Name',
    category: 'Category',
    variety: 'Variety',
    stock: 'Total Stock',
    packTier: 'Pack & Price',
    quality: 'Quality Grade',
    organic: 'Organic',
    description: 'Description',
  },
  categories: {
    GRAINS: 'Grains & Cereals',
    VEGETABLES: 'Vegetables',
    FRUITS: 'Fruits',
    PULSES: 'Pulses & Lentils',
    SPICES: 'Spices & Herbs',
    OILSEEDS: 'Oilseeds',
    DAIRY: 'Dairy & Ghee',
    ORGANIC_FERTILIZER: 'Organic Manure & Seeds',
    OTHER: 'Other Farm Produce',
  },
  units: {
    KG: 'kg',
    G: 'g',
    QUINTAL: 'Quintal',
    TON: 'Ton',
    LITER: 'Liter',
    ML: 'ml',
    PIECE: 'Piece',
    DOZEN: 'Dozen',
    BUNCH: 'Bunch',
  },
  grades: {
    PREMIUM: 'Premium',
    GRADE_A: 'Grade A',
    STANDARD: 'Standard',
  },
};

const HI_PACK: VoiceLocalePack = {
  greeting: 'नमस्ते! आइए बोलकर चैट के ज़रिए आपकी फसल की जानकारी जोड़ते हैं।',
  questions: {
    cropName: {
      question: 'आपकी फसल या उत्पाद का नाम क्या है?',
      hint: 'जैसे बोलें: "गेहूँ", "चावल", "टमाटर"',
    },
    cropCategory: {
      question: 'यह किस श्रेणी में आता है? अनाज, सब्ज़ी, फल, दाल, मसाले, या डेयरी?',
      hint: 'नीचे से चुनें या बोलें',
    },
    variety: {
      question: 'इस फसल की किस्म या प्रकार क्या है? न हो तो "छोड़ें" बोलें या दबाएं।',
      hint: 'जैसे बोलें: "देसी", "शरबती", "हाइब्रिड", या "छोड़ें"',
    },
    stock: {
      question: 'आपके पास कुल कितना स्टॉक उपलब्ध है और किस इकाई में?',
      hint: 'जैसे बोलें: "500 किलो", "10 क्विंटल", "50 लीटर"',
    },
    packTier: {
      question: 'आप किस पैक और कीमत पर बेचना चाहते हैं? जैसे: 5 किलो 200 रुपये।',
      hint: 'जैसे बोलें: "5 किलो 200 रुपये"',
    },
    qualityAndOrganic: {
      question: 'गुणवत्ता ग्रेड क्या है — प्रीमियम, ग्रेड ए, या सामान्य — और क्या यह जैविक है?',
      hint: 'जैसे बोलें: "ग्रेड ए जैविक", "प्रीमियम", या "छोड़ें"',
    },
    description: {
      question: 'फसल की ताज़गी या खेती के बारे में कुछ बताएं, या "छोड़ें" दबाएं।',
      hint: 'जैसे बोलें: "ताज़ा खेत की उपज, बिना केमिकल"',
    },
  },
  ui: {
    chooseLanguage: 'भाषा',
    restartChat: 'चैट फिर से शुरू करें',
    autoSpeakOn: 'आवाज़ चालू',
    autoSpeakOff: 'आवाज़ बंद',
    tapMic: 'बोलने के लिए माइक दबाएं',
    listening: 'सुन रहा है... अभी बोलें',
    inputPlaceholder: 'या यहाँ टाइप करें...',
    send: 'भेजें',
    skip: 'छोड़ें',
    skipped: 'छोड़ा गया',
    unsupportedMic: 'इस ब्राउज़र में माइक उपलब्ध नहीं है (Google Chrome उपयोग करें)। आप नीचे टाइप या विकल्प चुन सकते हैं।',
    noLocalTtsVoice: 'नोट: आपके डिवाइस में इस भाषा की आवाज़ इंस्टॉल नहीं है, इसलिए स्पीकर से आवाज़ नहीं आ सकती। चैट और टाइपिंग काम करेगी।',
    reviewAndPhotos: 'फोटो जोड़ें व फॉर्म देखें',
    publishNow: 'सीधे पब्लिश करें',
    listenSummary: 'विवरण सुनें',
    summaryTitle: 'आपका फसल विवरण',
    summarySpeechIntro: 'आपका फसल विवरण तैयार है:',
    summaryCompletePrompt: 'सभी प्रश्न पूरे हो गए हैं! नीचे अपना फसल विवरण देखें और फोटो जोड़कर पब्लिश करें।',
    confirmedPrefix: 'दर्ज हुआ',
    notProvided: 'नहीं बताया गया',
    organicYes: 'हाँ (जैविक)',
    organicNo: 'नहीं',
  },
  errors: {
    cropNameRequired: 'कृपया फसल का नाम बोलें या लिखें।',
    categoryUnrecognized: 'श्रेणी समझ नहीं आई। कृपया अनाज, सब्ज़ी, फल, दाल, मसाले चुनें या बोलें।',
    stockUnrecognized: 'कृपया मात्रा और इकाई बताएं, जैसे: "500 किलो" या "10 क्विंटल"।',
    packUnrecognized: 'कृपया पैक मात्रा और कीमत दोनों बताएं, जैसे: "5 किलो 200 रुपये"।',
    qualityUnrecognized: 'कृपया प्रीमियम, ग्रेड ए, सामान्य, जैविक बोलें या "छोड़ें" दबाएं।',
    micDenied: 'माइक्रोफोन की अनुमति नहीं मिली। ब्राउज़र में माइक अनुमति चालू करें।',
    noSpeech: 'कोई आवाज़ सुनाई नहीं दी। कृपया माइक दबाकर फिर बोलें।',
    network: 'नेटवर्क समस्या के कारण आवाज़ पहचानी नहीं जा सकी।',
    genericSpeech: 'आवाज़ समझने में दिक्कत हुई। कृपया फिर से बोलें या टाइप करें।',
  },
  summaryLabels: {
    cropName: 'फसल का नाम',
    category: 'श्रेणी',
    variety: 'किस्म',
    stock: 'कुल स्टॉक',
    packTier: 'पैक व कीमत',
    quality: 'गुणवत्ता ग्रेड',
    organic: 'जैविक',
    description: 'विवरण',
  },
  categories: {
    GRAINS: 'अनाज',
    VEGETABLES: 'सब्ज़ियाँ',
    FRUITS: 'फल',
    PULSES: 'दालें',
    SPICES: 'मसाले',
    OILSEEDS: 'तिलहन',
    DAIRY: 'डेयरी व घी',
    ORGANIC_FERTILIZER: 'जैविक खाद व बीज',
    OTHER: 'अन्य कृषि उपज',
  },
  units: {
    KG: 'किलो',
    G: 'ग्राम',
    QUINTAL: 'क्विंटल',
    TON: 'टन',
    LITER: 'लीटर',
    ML: 'मिलीलीटर',
    PIECE: 'पीस',
    DOZEN: 'दर्जन',
    BUNCH: 'गुच्छा',
  },
  grades: {
    PREMIUM: 'प्रीमियम',
    GRADE_A: 'ग्रेड ए',
    STANDARD: 'सामान्य',
  },
};

const KN_PACK: VoiceLocalePack = {
  greeting: 'ನಮಸ್ಕಾರ! ಧ್ವನಿ ಚಾಟ್ ಮೂಲಕ ನಿಮ್ಮ ಬೆಳೆಯ ವಿವರಗಳನ್ನು ಒಂದೊಂದಾಗಿ ಸೇರಿಸೋಣ.',
  questions: {
    cropName: {
      question: 'ನಿಮ್ಮ ಬೆಳೆ ಅಥವಾ ಉತ್ಪನ್ನದ ಹೆಸರು ಏನು?',
      hint: 'ಉದಾ: "ಗೋಧಿ", "ಅಕ್ಕಿ", "ಟೊಮೆಟೊ"',
    },
    cropCategory: {
      question: 'ಇದು ಯಾವ ವರ್ಗಕ್ಕೆ ಸೇರುತ್ತದೆ? ಧಾನ್ಯಗಳು, ತರಕಾರಿ, ಹಣ್ಣು, ಬೇಳೆ, ಮಸಾಲೆ, ಅಥವಾ ಡೈರಿ?',
      hint: 'ಕೆಳಗಿನ ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಮಾತನಾಡಿ',
    },
    variety: {
      question: 'ಈ ಬೆಳೆಯ ತಳಿ ಅಥವಾ ಪ್ರಕಾರ ಏನು? ಇಲ್ಲದಿದ್ದರೆ "ಬಿಡಿ" ಎಂದು ಹೇಳಿ.',
      hint: 'ಉದಾ: "ದೇಸಿ", "ಹೈಬ್ರಿಡ್", ಅಥವಾ "Skip"',
    },
    stock: {
      question: 'ನಿಮ್ಮ ಬಳಿ ಒಟ್ಟು ಎಷ್ಟು ದಾಸ್ತಾನು ಇದೆ ಮತ್ತು ಯಾವ ಘಟಕದಲ್ಲಿ?',
      hint: 'ಉದಾ: "500 ಕಿಲೋ", "10 ಕ್ವಿಂಟಾಲ್"',
    },
    packTier: {
      question: 'ನೀವು ಯಾವ ಪ್ಯಾಕ್ ಗಾತ್ರ ಮತ್ತು ಬೆಲೆಗೆ ಮಾರಾಟ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ? ಉದಾಹರಣೆಗೆ 5 ಕಿಲೋ 200 ರೂಪಾಯಿ.',
      hint: 'ಉದಾ: "5 ಕಿಲೋ 200 ರೂಪಾಯಿ"',
    },
    qualityAndOrganic: {
      question: 'ಗುಣಮಟ್ಟದ ದರ್ಜೆ ಏನು — ಪ್ರೀಮಿಯಂ, ಗ್ರೇಡ್ ಎ, ಅಥವಾ ಸ್ಟ್ಯಾಂಡರ್ಡ್ — ಮತ್ತು ಇದು ಸಾವಯವವೇ?',
      hint: 'ಉದಾ: "ಗ್ರೇಡ್ ಎ ಸಾವಯವ" ಅಥವಾ "Skip"',
    },
    description: {
      question: 'ಬೆಳೆಯ ತಾಜಾತನ ಅಥವಾ ಕೃಷಿ ವಿಧಾನದ ಬಗ್ಗೆ ಸ್ವಲ್ಪ ತಿಳಿಸಿ, ಅಥವಾ "Skip" ಒತ್ತಿರಿ.',
      hint: 'ಉದಾ: "ತಾಜಾ ತೋಟದ ಬೆಳೆ" ಅಥವಾ "Skip"',
    },
  },
  ui: {
    chooseLanguage: 'ಭಾಷೆ',
    restartChat: 'ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ',
    autoSpeakOn: 'ಧ್ವನಿ ಆನ್',
    autoSpeakOff: 'ಧ್ವನಿ ಆಫ್',
    tapMic: 'ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿರಿ',
    listening: 'ಕೇಳುತ್ತಿದೆ... ಈಗ ಮಾತನಾಡಿ',
    inputPlaceholder: 'ಅಥವಾ ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...',
    send: 'ಕಳುಹಿಸಿ',
    skip: 'ಬಿಡಿ',
    skipped: 'ಬಿಡಲಾಗಿದೆ',
    unsupportedMic: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮೈಕ್ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ (Google Chrome ಬಳಸಿ). ನೀವು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಬಹುದು.',
    noLocalTtsVoice: 'ಗಮನಿಸಿ: ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಪ್ಯಾಕ್ ಇಲ್ಲದಿರಬಹುದು, ಆದ್ದರಿಂದ ಆಡಿಯೋ ಕೇಳಿಸದಿರಬಹುದು. ಚಾಟ್ ಮತ್ತು ಟೈಪಿಂಗ್ ಕೆಲಸ ಮಾಡುತ್ತದೆ.',
    reviewAndPhotos: 'ಫೋಟೋ ಸೇರಿಸಿ ಮತ್ತು ಫಾರ್ಮ್ ನೋಡಿ',
    publishNow: 'ಈಗಲೇ ಪ್ರಕಟಿಸಿ',
    listenSummary: 'ವಿವರ ಕೇಳಿ',
    summaryTitle: 'ನಿಮ್ಮ ಬೆಳೆಯ ವಿವರಗಳು',
    summarySpeechIntro: 'ನಿಮ್ಮ ಬೆಳೆಯ ವಿವರಗಳು ಸಿದ್ಧವಾಗಿವೆ:',
    summaryCompletePrompt: 'ಎಲ್ಲಾ ಪ್ರಶ್ನೆಗಳು ಪೂರ್ಣಗೊಂಡಿವೆ! ಕೆಳಗೆ ನಿಮ್ಮ ಬೆಳೆಯ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    confirmedPrefix: 'ದಾಖಲಾಗಿದೆ',
    notProvided: 'ನೀಡಿಲ್ಲ',
    organicYes: 'ಹೌದು (ಸಾವಯವ)',
    organicNo: 'ಇಲ್ಲ',
  },
  errors: {
    cropNameRequired: 'ದಯವಿಟ್ಟು ಬೆಳೆಯ ಹೆಸರನ್ನು ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    categoryUnrecognized: 'ವರ್ಗ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗಿನಿಂದ ಆಯ್ಕೆಮಾಡಿ.',
    stockUnrecognized: 'ದಯವಿಟ್ಟು ಪ್ರಮಾಣ ಮತ್ತು ಘಟಕವನ್ನು ತಿಳಿಸಿ, ಉದಾ: "500 kg".',
    packUnrecognized: 'ದಯವಿಟ್ಟು ಪ್ಯಾಕ್ ಪ್ರಮಾಣ ಮತ್ತು ಬೆಲೆ ಎರಡನ್ನೂ ತಿಳಿಸಿ, ಉದಾ: "5 kg 200".',
    qualityUnrecognized: 'ದಯವಿಟ್ಟು ಪ್ರೀಮಿಯಂ, ಗ್ರೇಡ್ ಎ, ಸಾವಯವ ಹೇಳಿ ಅಥವಾ ಬಿಡಿ ಒತ್ತಿರಿ.',
    micDenied: 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ.',
    noSpeech: 'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಮಾತನಾಡಿ.',
    network: 'ನೆಟ್‌ವರ್ಕ್ ದೋಷ. ದಯವಿಟ್ಟು ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ.',
    genericSpeech: 'ಧ್ವನಿ ಗುರುತಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
  },
  summaryLabels: {
    cropName: 'ಬೆಳೆಯ ಹೆಸರು',
    category: 'ವರ್ಗ',
    variety: 'ತಳಿ',
    stock: 'ಒಟ್ಟು ದಾಸ್ತಾನು',
    packTier: 'ಪ್ಯಾಕ್ ಮತ್ತು ಬೆಲೆ',
    quality: 'ಗುಣಮಟ್ಟ',
    organic: 'ಸಾವಯವ',
    description: 'ವಿವರಣೆ',
  },
  categories: {
    GRAINS: 'ಧಾನ್ಯಗಳು',
    VEGETABLES: 'ತರಕಾರಿಗಳು',
    FRUITS: 'ಹಣ್ಣುಗಳು',
    PULSES: 'ಬೇಳೆಕಾಳುಗಳು',
    SPICES: 'ಮಸಾಲೆಗಳು',
    OILSEEDS: 'ಎಣ್ಣೆಬೀಜಗಳು',
    DAIRY: 'ಡೈರಿ ಮತ್ತು ತುಪ್ಪ',
    ORGANIC_FERTILIZER: 'ಸಾವಯವ ಗೊಬ್ಬರ',
    OTHER: 'ಇತರೆ',
  },
  units: {
    KG: 'ಕಿಲೋ',
    G: 'ಗ್ರಾಂ',
    QUINTAL: 'ಕ್ವಿಂಟಾಲ್',
    TON: 'ಟನ್',
    LITER: 'ಲೀಟರ್',
    ML: 'ಮಿಲಿ',
    PIECE: 'ತುಂಡು',
    DOZEN: 'ಡಜನ್',
    BUNCH: 'ಗೊಂಚಲು',
  },
  grades: {
    PREMIUM: 'ಪ್ರೀಮಿಯಂ',
    GRADE_A: 'ಗ್ರೇಡ್ ಎ',
    STANDARD: 'ಸಾಮಾನ್ಯ',
  },
};

const ML_PACK: VoiceLocalePack = {
  greeting: 'നമസ്കാരം! വോയ്‌സ് ചാറ്റിലൂടെ നിങ്ങളുടെ വിളയുടെ വിവരങ്ങൾ ചേർക്കാം.',
  questions: {
    cropName: {
      question: 'നിങ്ങളുടെ വിളയുടെ അല്ലെങ്കിൽ ഉൽപ്പന്നത്തിന്റെ പേര് എന്താണ്?',
      hint: 'ഉദാ: "അരി", "തക്കാളി", "കുരുമുളക്"',
    },
    cropCategory: {
      question: 'ഇത് ഏത് വിഭാഗത്തിൽപ്പെടുന്നു? ധാന്യങ്ങൾ, പച്ചക്കറി, പഴം, പയറുവർഗ്ഗം, സുഗന്ധവ്യഞ്ജനം, അല്ലെങ്കിൽ പാലുൽപ്പന്നം?',
      hint: 'താഴെ നിന്ന് തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ പറയുക',
    },
    variety: {
      question: 'ഈ വിളയുടെ ഇനം ഏതാണ്? ഇല്ലെങ്കിൽ "ഒഴിവാക്കുക" എന്ന് പറയുക.',
      hint: 'ഉദാ: "നാടൻ", "ഹൈബ്രിഡ്", അല്ലെങ്കിൽ "Skip"',
    },
    stock: {
      question: 'നിങ്ങളുടെ കയ്യിൽ ആകെ എത്ര സ്റ്റോക്ക് ഉണ്ട്, ഏത് അളവിലാണ്?',
      hint: 'ഉദാ: "500 കിലോ", "10 ക്വിന്റൽ"',
    },
    packTier: {
      question: 'ഏത് പാക്കറ്റ് അളവിലും വിലയിലുമാണ് വിൽക്കാൻ ആഗ്രഹിക്കുന്നത്? ഉദാ: 5 കിലോ 200 രൂപ.',
      hint: 'ഉദാ: "5 കിലോ 200 രൂപ"',
    },
    qualityAndOrganic: {
      question: 'ഗുണനിലവാരം എന്താണ് — പ്രീമിയം, ഗ്രേഡ് എ, അല്ലെങ്കിൽ സ്റ്റാൻഡേർഡ് — ഇത് ജൈവമാണോ?',
      hint: 'ഉദാ: "ഗ്രേഡ് എ ജൈവം" അല്ലെങ്കിൽ "Skip"',
    },
    description: {
      question: 'വിളയുടെ പുതുമയെക്കുറിച്ചോ കൃഷിരീതിയെക്കുറിച്ചോ അല്പം പറയുക, അല്ലെങ്കിൽ ഒഴിവാക്കുക.',
      hint: 'ഉദാ: "നാടൻ ജൈവ കൃഷി" അല്ലെങ്കിൽ "Skip"',
    },
  },
  ui: {
    chooseLanguage: 'ഭാഷ',
    restartChat: 'വീണ്ടും തുടങ്ങുക',
    autoSpeakOn: 'ശബ്ദം ഓൺ',
    autoSpeakOff: 'ശബ്ദം ഓഫ്',
    tapMic: 'സംസാരിക്കാൻ മൈക്ക് അമർത്തുക',
    listening: 'കേൾക്കുന്നു... ഇപ്പോൾ സംസാരിക്കുക',
    inputPlaceholder: 'അല്ലെങ്കിൽ ഇവിടെ ടൈപ്പ് ചെയ്യുക...',
    send: 'അയയ്ക്കുക',
    skip: 'ഒഴിവാക്കുക',
    skipped: 'ഒഴിവാക്കി',
    unsupportedMic: 'ഈ ബ്രൗസറിൽ മൈക്ക് ലഭ്യമല്ല (Google Chrome ഉപയോഗിക്കുക). താഴെ ടൈപ്പ് ചെയ്യാം.',
    noLocalTtsVoice: 'കുറിപ്പ്: നിങ്ങളുടെ ഉപകരണത്തിൽ മലയാളം ശബ്ദ പായ്ക്ക് ഇൻസ്റ്റാൾ ചെയ്തിട്ടില്ലെങ്കിൽ ശബ്ദം കേൾക്കില്ല. ചാറ്റും ടൈപ്പിംഗും പ്രവർത്തിക്കും.',
    reviewAndPhotos: 'ഫോട്ടോ ചേർക്കുക & ഫോം കാണുക',
    publishNow: 'ഉടൻ പ്രസിദ്ധീകരിക്കുക',
    listenSummary: 'വിവരണം കേൾക്കുക',
    summaryTitle: 'നിങ്ങളുടെ വിള വിവരങ്ങൾ',
    summarySpeechIntro: 'നിങ്ങളുടെ വിളയുടെ വിവരങ്ങൾ തയ്യാറാണ്:',
    summaryCompletePrompt: 'എല്ലാ ചോദ്യങ്ങളും പൂർത്തിയായി! താഴെ വിവരങ്ങൾ പരിശോധിക്കുക.',
    confirmedPrefix: 'രേഖപ്പെടുത്തി',
    notProvided: 'നൽകിയിട്ടില്ല',
    organicYes: 'അതെ (ജൈവം)',
    organicNo: 'അല്ല',
  },
  errors: {
    cropNameRequired: 'ദയവായി വിളയുടെ പേര് പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യുക.',
    categoryUnrecognized: 'വിഭാഗം തിരിച്ചറിയാനായില്ല. ദയവായി താഴെ നിന്ന് തിരഞ്ഞെടുക്കുക.',
    stockUnrecognized: 'ദയവായി അളവും യൂണിറ്റും പറയുക, ഉദാ: "500 കിലോ".',
    packUnrecognized: 'ദയവായി പാക്ക് അളവും വിലയും പറയുക, ഉദാ: "5 കിലോ 200 രൂപ".',
    qualityUnrecognized: 'പ്രീമിയം, ഗ്രേഡ് എ, ജൈവം എന്ന് പറയുക അല്ലെങ്കിൽ ഒഴിവാക്കുക.',
    micDenied: 'മൈക്രോഫോൺ അനുമതി ലഭിച്ചില്ല.',
    noSpeech: 'ശബ്ദം കേട്ടില്ല. ദയവായി വീണ്ടും സംസാരിക്കുക.',
    network: 'നെറ്റ്‌വർക്ക് പിശക്. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
    genericSpeech: 'ശബ്ദം തിരിച്ചറിയാനായില്ല. വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.',
  },
  summaryLabels: {
    cropName: 'വിളയുടെ പേര്',
    category: 'വിഭാഗം',
    variety: 'ഇനം',
    stock: 'ആകെ സ്റ്റോക്ക്',
    packTier: 'പാക്ക് & വില',
    quality: 'ഗുണനിലവാരം',
    organic: 'ജൈവം',
    description: 'വിവരണം',
  },
  categories: {
    GRAINS: 'ധാന്യങ്ങൾ',
    VEGETABLES: 'പച്ചക്കറികൾ',
    FRUITS: 'പഴങ്ങൾ',
    PULSES: 'പയറുവർഗ്ഗങ്ങൾ',
    SPICES: 'സുഗന്ധവ്യഞ്ജനങ്ങൾ',
    OILSEEDS: 'എണ്ണക്കുരുക്കൾ',
    DAIRY: 'പാലുൽപ്പന്നങ്ങൾ',
    ORGANIC_FERTILIZER: 'ജൈവ വളം',
    OTHER: 'മറ്റുള്ളവ',
  },
  units: {
    KG: 'കിലോ',
    G: 'ഗ്രാം',
    QUINTAL: 'ക്വിന്റൽ',
    TON: 'ടൺ',
    LITER: 'ലിറ്റർ',
    ML: 'മില്ലി',
    PIECE: 'എണ്ണം',
    DOZEN: 'ഡസൻ',
    BUNCH: 'കുല',
  },
  grades: {
    PREMIUM: 'പ്രീമിയം',
    GRADE_A: 'ഗ്രേഡ് എ',
    STANDARD: 'സാധാരണ',
  },
};

const TA_PACK: VoiceLocalePack = {
  greeting: 'வணக்கம்! குரல் அரட்டை மூலம் உங்கள் பயிர் விவரங்களைச் சேர்ப்போம்.',
  questions: {
    cropName: { question: 'உங்கள் பயிர் அல்லது விளைபொருளின் பெயர் என்ன?', hint: 'எ.கா: "அரிசி", "கோதுமை", "தக்காளி"' },
    cropCategory: { question: 'இது எந்த வகை? தானியங்கள், காய்கறிகள், பழங்கள், பருப்பு, மசாலா, அல்லது பால் பொருள்?', hint: 'கீழே தேர்ந்தெடுக்கவும் அல்லது பேசவும்' },
    variety: { question: 'இந்தப் பயிரின் ரகம் என்ன? இல்லையெனில் "தவிர்" என்று சொல்லவும்.', hint: 'எ.கா: "நாட்டு ரகம்", அல்லது "Skip"' },
    stock: { question: 'உங்களிடம் மொத்த கையிருப்பு எவ்வளவு, எந்த அலகில் உள்ளது?', hint: 'எ.கா: "500 கிலோ", "10 குவிண்டால்"' },
    packTier: { question: 'எந்தப் பேக் அளவு மற்றும் விலையில் விற்க விரும்புகிறீர்கள்? எ.கா: 5 கிலோ 200 ரூபாய்.', hint: 'எ.கா: "5 கிலோ 200 ரூபாய்"' },
    qualityAndOrganic: { question: 'தரம் என்ன — பிரீமியம், கிரேடு ஏ, அல்லது சாதாரணம் — இது இயற்கை முறையா?', hint: 'எ.கா: "கிரேடு ஏ இயற்கை" அல்லது "Skip"' },
    description: { question: 'பயிரின் தரம் அல்லது சாகுபடி பற்றி சிறிது கூறுங்கள், அல்லது தவிர்க்கவும்.', hint: 'எ.கா: "புதிய பண்ணை விளைச்சல்"' },
  },
  ui: {
    chooseLanguage: 'மொழி',
    restartChat: 'மீண்டும் தொடங்கு',
    autoSpeakOn: 'குரல் ஆன்',
    autoSpeakOff: 'குரல் ஆஃப்',
    tapMic: 'பேச மைக் அழுத்தவும்',
    listening: 'கேட்கிறது... இப்போது பேசுங்கள்',
    inputPlaceholder: 'அல்லது இங்கே தட்டச்சு செய்யவும்...',
    send: 'அனுப்பு',
    skip: 'தவிர்',
    skipped: 'தவிர்க்கப்பட்டது',
    unsupportedMic: 'இந்த உலாவியில் மைக் ஆதரிக்கப்படவில்லை (Google Chrome பயன்படுத்தவும்).',
    noLocalTtsVoice: 'குறிப்பு: உங்கள் சாதனத்தில் தமிழ் குரல் தொகுப்பு இல்லாவிட்டால் ஒலி கேட்காமல் போகலாம்.',
    reviewAndPhotos: 'புகைப்படம் சேர் & படிவம் பார்',
    publishNow: 'இப்போதே வெளியிடு',
    listenSummary: 'விவரத்தைக் கேள்',
    summaryTitle: 'உங்கள் பயிர் விவரம்',
    summarySpeechIntro: 'உங்கள் பயிர் விவரம் தயாராக உள்ளது:',
    summaryCompletePrompt: 'அனைத்து கேள்விகளும் முடிந்தன! கீழே உங்கள் விவரங்களைச் சரிபார்க்கவும்.',
    confirmedPrefix: 'பதிவானது',
    notProvided: 'குறிப்பிடவில்லை',
    organicYes: 'ஆம் (இயற்கை)',
    organicNo: 'இல்லை',
  },
  errors: {
    cropNameRequired: 'தயவுசெய்து பயிரின் பெயரைக் கூறவும் அல்லது தட்டச்சு செய்யவும்.',
    categoryUnrecognized: 'வகை புரியவில்லை. கீழே இருந்து தேர்ந்தெடுக்கவும்.',
    stockUnrecognized: 'அளவு மற்றும் அலகைக் கூறவும், எ.கா: "500 கிலோ".',
    packUnrecognized: 'பேக் அளவு மற்றும் விலை இரண்டையும் கூறவும், எ.கா: "5 கிலோ 200".',
    qualityUnrecognized: 'பிரீமியம், கிரேடு ஏ, இயற்கை எனக் கூறவும் அல்லது தவிர் அழுத்தவும்.',
    micDenied: 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது.',
    noSpeech: 'குரல் கேட்கவில்லை. மீண்டும் பேசவும்.',
    network: 'நெட்வொர்க் பிழை.',
    genericSpeech: 'குரலைப் புரிந்துகொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
  },
  summaryLabels: {
    cropName: 'பயிர் பெயர்',
    category: 'வகை',
    variety: 'ரகம்',
    stock: 'மொத்த கையிருப்பு',
    packTier: 'பேக் & விலை',
    quality: 'தரம்',
    organic: 'இயற்கை',
    description: 'விளக்கம்',
  },
  categories: {
    GRAINS: 'தானியங்கள்',
    VEGETABLES: 'காய்கறிகள்',
    FRUITS: 'பழங்கள்',
    PULSES: 'பருப்பு வகைகள்',
    SPICES: 'மசாலா பொருட்கள்',
    OILSEEDS: 'எண்ணெய் வித்துக்கள்',
    DAIRY: 'பால் பொருட்கள்',
    ORGANIC_FERTILIZER: 'இயற்கை உரம்',
    OTHER: 'மற்றவை',
  },
  units: {
    KG: 'கிலோ',
    G: 'கிராம்',
    QUINTAL: 'குவிண்டால்',
    TON: 'டன்',
    LITER: 'லிட்டர்',
    ML: 'மிலி',
    PIECE: 'எண்ணிக்கை',
    DOZEN: 'டஜன்',
    BUNCH: 'கட்டு',
  },
  grades: {
    PREMIUM: 'பிரீமியம்',
    GRADE_A: 'கிரேடு ஏ',
    STANDARD: 'சாதாரணம்',
  },
};

const TE_PACK: VoiceLocalePack = {
  greeting: 'నమస్కారం! వాయిస్ చాట్ ద్వారా మీ పంట వివరాలను ఒక్కొక్కటిగా చేర్చుదాం.',
  questions: {
    cropName: { question: 'మీ పంట లేదా ఉత్పత్తి పేరు ఏమిటి?', hint: 'ఉదా: "వరి", "గోధుమలు", "టమాటా"' },
    cropCategory: { question: 'ఇది ఏ వర్గానికి చెందుతుంది? ధాన్యాలు, కూరగాయలు, పండ్లు, పప్పులు, మసాలాలు, లేదా డెయిరీ?', hint: 'కింద ఎంచుకోండి లేదా మాట్లాడండి' },
    variety: { question: 'ఈ పంట రకం ఏమిటి? లేకపోతే "వదిలేయండి" అనండి.', hint: 'ఉదా: "దేశీ", "హైబ్రిడ్", లేదా "Skip"' },
    stock: { question: 'మీ వద్ద మొత్తం ఎంత స్టాక్ ఉంది మరియు ఏ యూనిట్‌లో?', hint: 'ఉదా: "500 కిలోలు", "10 క్వింటాళ్ళు"' },
    packTier: { question: 'మీరు ఏ ప్యాక్ పరిమాణం మరియు ధరకు అమ్మాలనుకుంటున్నారు? ఉదా: 5 కిలోలు 200 రూపాయలు.', hint: 'ఉదా: "5 కిలోలు 200 రూపాయలు"' },
    qualityAndOrganic: { question: 'నాణ్యత గ్రేడ్ ఏమిటి — ప్రీమియం, గ్రేడ్ ఏ, లేదా సాధారణం — మరియు ఇది సేంద్రీయమా?', hint: 'ఉదా: "గ్రేడ్ ఏ ఆర్గానిక్" లేదా "Skip"' },
    description: { question: 'పంట తాజాదనం లేదా సాగు విధానం గురించి చెప్పండి, లేదా వదిలేయండి.', hint: 'ఉదా: "తాజా పొలం పంట"' },
  },
  ui: {
    chooseLanguage: 'భాష',
    restartChat: 'మళ్ళీ ప్రారంభించు',
    autoSpeakOn: 'వాయిస్ ఆన్',
    autoSpeakOff: 'వాయిస్ ఆఫ్',
    tapMic: 'మాట్లాడటానికి మైక్ నొక్కండి',
    listening: 'వింటోంది... ఇప్పుడు మాట్లాడండి',
    inputPlaceholder: 'లేదా ఇక్కడ టైప్ చేయండి...',
    send: 'పంపు',
    skip: 'వదిలేయండి',
    skipped: 'వదిలివేయబడింది',
    unsupportedMic: 'ఈ బ్రౌజర్‌లో మైక్ పనిచేయదు (Google Chrome వాడండి).',
    noLocalTtsVoice: 'గమనిక: మీ పరికరంలో తెలుగు వాయిస్ ప్యాక్ లేకపోతే ఆడియో రాకపోవచ్చు.',
    reviewAndPhotos: 'ఫోటోలు జోడించు & ఫారం చూడు',
    publishNow: 'ఇప్పుడే ప్రచురించు',
    listenSummary: 'వివరణ వినండి',
    summaryTitle: 'మీ పంట వివరాలు',
    summarySpeechIntro: 'మీ పంట వివరాలు సిద్ధంగా ఉన్నాయి:',
    summaryCompletePrompt: 'అన్ని ప్రశ్నలు పూర్తయ్యాయి! కింద మీ పంట వివరాలను పరిశీలించండి.',
    confirmedPrefix: 'నమోదైంది',
    notProvided: 'ఇవ్వలేదు',
    organicYes: 'అవును (సేంద్రీయం)',
    organicNo: 'కాదు',
  },
  errors: {
    cropNameRequired: 'దయచేసి పంట పేరు చెప్పండి లేదా టైప్ చేయండి.',
    categoryUnrecognized: 'వర్గం అర్థం కాలేదు. కింద నుండి ఎంచుకోండి.',
    stockUnrecognized: 'పరిమాణం మరియు యూనిట్ చెప్పండి, ఉదా: "500 కిలోలు".',
    packUnrecognized: 'ప్యాక్ పరిమాణం మరియు ధర రెండూ చెప్పండి, ఉదా: "5 కిలోలు 200".',
    qualityUnrecognized: 'ప్రీమియం, గ్రేడ్ ఏ, సేంద్రీయం అని చెప్పండి లేదా వదిలేయండి.',
    micDenied: 'మైక్రోఫోన్ అనుమతి లేదు.',
    noSpeech: 'మాట వినిపించలేదు. మళ్ళీ మాట్లాడండి.',
    network: 'నెట్‌వర్క్ లోపం.',
    genericSpeech: 'మాట గుర్తించలేకపోయాము. మళ్ళీ ప్రయత్నించండి లేదా టైప్ చేయండి.',
  },
  summaryLabels: {
    cropName: 'పంట పేరు',
    category: 'వర్గం',
    variety: 'రకం',
    stock: 'మొత్తం స్టాక్',
    packTier: 'ప్యాక్ & ధర',
    quality: 'నాణ్యత',
    organic: 'సేంద్రీయం',
    description: 'వివరణ',
  },
  categories: {
    GRAINS: 'ధాన్యాలు',
    VEGETABLES: 'కూరగాయలు',
    FRUITS: 'పండ్లు',
    PULSES: 'పప్పుదినుసులు',
    SPICES: 'సుగంధ ద్రవ్యాలు',
    OILSEEDS: 'నూనె గింజలు',
    DAIRY: 'డెయిరీ',
    ORGANIC_FERTILIZER: 'సేంద్రీయ ఎరువు',
    OTHER: 'ఇతర',
  },
  units: {
    KG: 'కిలో',
    G: 'గ్రాము',
    QUINTAL: 'క్వింటాల్',
    TON: 'టన్ను',
    LITER: 'లీటర్',
    ML: 'మి.లీ',
    PIECE: 'పీస్',
    DOZEN: 'డజను',
    BUNCH: 'కట్ట',
  },
  grades: {
    PREMIUM: 'ప్రీమియం',
    GRADE_A: 'గ్రేడ్ ఏ',
    STANDARD: 'సాధారణ',
  },
};

const MR_PACK: VoiceLocalePack = {
  greeting: 'नमस्कार! चला व्हॉइस चॅटद्वारे तुमच्या पिकाची माहिती जोडूया.',
  questions: {
    cropName: { question: 'तुमच्या पिकाचे किंवा उत्पादनाचे नाव काय आहे?', hint: 'उदा: "गहू", "तांदूळ", "टोमॅटो"' },
    cropCategory: { question: 'हे कोणत्या वर्गात येते? धान्य, भाजीपाला, फळे, डाळी, मसाले, की दुग्धजन्य?', hint: 'खाली निवडा किंवा बोला' },
    variety: { question: 'या पिकाची जात कोणती आहे? नसल्यास "सोडा" म्हणा.', hint: 'उदा: "देशी", "हायब्रिड", किंवा "Skip"' },
    stock: { question: 'तुमच्याकडे एकूण किती साठा आहे आणि कोणत्या युनिटमध्ये?', hint: 'उदा: "500 किलो", "10 क्विंटल"' },
    packTier: { question: 'तुम्ही कोणत्या पॅक व किमतीत विकू इच्छिता? उदा: 5 किलो 200 रुपये.', hint: 'उदा: "5 किलो 200 रुपये"' },
    qualityAndOrganic: { question: 'दर्जा कोणता — प्रीमियम, ग्रेड ए, की सामान्य — आणि हे सेंद्रिय आहे का?', hint: 'उदा: "ग्रेड ए सेंद्रिय" किंवा "Skip"' },
    description: { question: 'पिकाच्या ताजेपणाबद्दल किंवा शेतीबद्दल सांगा, किंवा सोडा दाबा.', hint: 'उदा: "ताजे शेतातील पीक"' },
  },
  ui: {
    chooseLanguage: 'भाषा',
    restartChat: 'पुन्हा सुरू करा',
    autoSpeakOn: 'आवाज चालू',
    autoSpeakOff: 'आवाज बंद',
    tapMic: 'बोलण्यासाठी माइक दाबा',
    listening: 'ऐकत आहे... आता बोला',
    inputPlaceholder: 'किंवा येथे टाइप करा...',
    send: 'पाठवा',
    skip: 'सोडा',
    skipped: 'सोडले',
    unsupportedMic: 'या ब्राउझरमध्ये माइक उपलब्ध नाही (Google Chrome वापरा).',
    noLocalTtsVoice: 'टीप: तुमच्या डिव्हाइसवर मराठी आवाज नसल्यास ऑडिओ ऐकू येणार नाही.',
    reviewAndPhotos: 'फोटो जोडा व फॉर्म पहा',
    publishNow: 'आता प्रकाशित करा',
    listenSummary: 'तपशील ऐका',
    summaryTitle: 'तुमच्या पिकाचा तपशील',
    summarySpeechIntro: 'तुमच्या पिकाचा तपशील तयार आहे:',
    summaryCompletePrompt: 'सर्व प्रश्न पूर्ण झाले आहेत! खाली तपशील तपासा.',
    confirmedPrefix: 'नोंदवले',
    notProvided: 'दिलेले नाही',
    organicYes: 'होय (सेंद्रिय)',
    organicNo: 'नाही',
  },
  errors: {
    cropNameRequired: 'कृपया पिकाचे नाव सांगा किंवा टाइप करा.',
    categoryUnrecognized: 'वर्ग समजला नाही. कृपया खाली निवडा.',
    stockUnrecognized: 'कृपया प्रमाण व युनिट सांगा, उदा: "500 किलो".',
    packUnrecognized: 'कृपया पॅक प्रमाण आणि किंमत दोन्ही सांगा, उदा: "5 किलो 200 रुपये".',
    qualityUnrecognized: 'प्रीमियम, ग्रेड ए, सेंद्रिय बोला किंवा सोडा दाबा.',
    micDenied: 'मायक्रोफोन परवानगी नाकारली.',
    noSpeech: 'आवाज ऐकू आला नाही. कृपया पुन्हा बोला.',
    network: 'नेटवर्क त्रुटी.',
    genericSpeech: 'आवाज ओळखता आला नाही. पुन्हा प्रयत्न करा किंवा टाइप करा.',
  },
  summaryLabels: {
    cropName: 'पिकाचे नाव',
    category: 'वर्ग',
    variety: 'जात',
    stock: 'एकूण साठा',
    packTier: 'पॅक व किंमत',
    quality: 'दर्जा',
    organic: 'सेंद्रिय',
    description: 'तपशील',
  },
  categories: {
    GRAINS: 'धान्य',
    VEGETABLES: 'भाजीपाला',
    FRUITS: 'फळे',
    PULSES: 'डाळी',
    SPICES: 'मसाले',
    OILSEEDS: 'तेलबिया',
    DAIRY: 'दुग्धजन्य',
    ORGANIC_FERTILIZER: 'सेंद्रिय खत',
    OTHER: 'इतर',
  },
  units: {
    KG: 'किलो',
    G: 'ग्रॅम',
    QUINTAL: 'क्विंटल',
    TON: 'टन',
    LITER: 'लिटर',
    ML: 'मिली',
    PIECE: 'नग',
    DOZEN: 'डझन',
    BUNCH: 'जुडी',
  },
  grades: {
    PREMIUM: 'प्रीमियम',
    GRADE_A: 'ग्रेड ए',
    STANDARD: 'सामान्य',
  },
};

const GU_PACK: VoiceLocalePack = {
  greeting: 'નમસ્તે! વૉઇસ ચેટ દ્વારા તમારા પાકની વિગતો ઉમેરીએ.',
  questions: {
    cropName: { question: 'તમારા પાક અથવા ઉત્પાદનનું નામ શું છે?', hint: 'દા.ત. "ઘઉં", "ચોખા", "ટામેટા"' },
    cropCategory: { question: 'આ કઈ શ્રેણીમાં આવે છે? અનાજ, શાકભાજી, ફળો, કઠોળ, મસાલા, કે ડેરી?', hint: 'નીચેથી પસંદ કરો અથવા બોલો' },
    variety: { question: 'આ પાકની જાત કઈ છે? ન હોય તો "છોડો" બોલો.', hint: 'દા.ત. "દેશી", "હાઇબ્રિડ", અથવા "Skip"' },
    stock: { question: 'તમારી પાસે કુલ કેટલો સ્ટોક છે અને કયા એકમમાં?', hint: 'દા.ત. "500 કિલો", "10 ક્વિન્ટલ"' },
    packTier: { question: 'તમે કયા પેક અને કિંમતે વેચવા માંગો છો? દા.ત. 5 કિલો 200 રૂપિયા.', hint: 'દા.ત. "5 કિલો 200 રૂપિયા"' },
    qualityAndOrganic: { question: 'ગુણવત્તા ગ્રેડ શું છે — પ્રીમિયમ, ગ્રેડ એ, કે સામાન્ય — અને શું તે ઓર્ગેનિક છે?', hint: 'દા.ત. "ગ્રેડ એ ઓર્ગેનિક" અથવા "Skip"' },
    description: { question: 'પાકની તાજગી કે ખેતી વિશે થોડું જણાવો, અથવા છોડો દબાવો.', hint: 'દા.ત. "તાજો ખેતરનો પાક"' },
  },
  ui: {
    chooseLanguage: 'ભાષા',
    restartChat: 'ફરી શરૂ કરો',
    autoSpeakOn: 'અવાજ ચાલુ',
    autoSpeakOff: 'અવાજ બંધ',
    tapMic: 'બોલવા માટે માઇક દબાવો',
    listening: 'સાંભળે છે... હવે બોલો',
    inputPlaceholder: 'અથવા અહીં ટાઇપ કરો...',
    send: 'મોકલો',
    skip: 'છોડો',
    skipped: 'છોડ્યું',
    unsupportedMic: 'આ બ્રાઉઝરમાં માઇક સપોર્ટ નથી (Google Chrome વાપરો).',
    noLocalTtsVoice: 'નોંધ: તમારા ઉપકરણમાં ગુજરાતી અવાજ ઉપલબ્ધ ન હોય તો ઓડિયો ન સંભળાય.',
    reviewAndPhotos: 'ફોટો ઉમેરો અને ફોર્મ જુઓ',
    publishNow: 'અત્યારે પ્રકાશિત કરો',
    listenSummary: 'વિગત સાંભળો',
    summaryTitle: 'તમારા પાકની વિગતો',
    summarySpeechIntro: 'તમારા પાકની વિગતો તૈયાર છે:',
    summaryCompletePrompt: 'બધા પ્રશ્નો પૂર્ણ થયા! નીચે વિગતો તપાસો.',
    confirmedPrefix: 'નોંધાયું',
    notProvided: 'આપેલ નથી',
    organicYes: 'હા (ઓર્ગેનિક)',
    organicNo: 'ના',
  },
  errors: {
    cropNameRequired: 'કૃપા કરીને પાકનું નામ બોલો અથવા ટાઇપ કરો.',
    categoryUnrecognized: 'શ્રેણી સમજાઈ નહીં. નીચેથી પસંદ કરો.',
    stockUnrecognized: 'જથ્થો અને એકમ જણાવો, દા.ત. "500 કિલો".',
    packUnrecognized: 'પેક જથ્થો અને કિંમત બંને જણાવો, દા.ત. "5 કિલો 200".',
    qualityUnrecognized: 'પ્રીમિયમ, ગ્રેડ એ, ઓર્ગેનિક બોલો અથવા છોડો દબાવો.',
    micDenied: 'માઇક્રોફોન મંજૂરી મળી નથી.',
    noSpeech: 'અવાજ સંભળાયો નહીં. ફરી બોલો.',
    network: 'નેટવર્ક ભૂલ.',
    genericSpeech: 'અવાજ ઓળખી શકાયો નહીં. ફરી પ્રયાસ કરો અથવા ટાઇપ કરો.',
  },
  summaryLabels: {
    cropName: 'પાકનું નામ',
    category: 'શ્રેણી',
    variety: 'જાત',
    stock: 'કુલ સ્ટોક',
    packTier: 'પેક અને કિંમત',
    quality: 'ગુણવત્તા',
    organic: 'ઓર્ગેનિક',
    description: 'વર્ણન',
  },
  categories: {
    GRAINS: 'અનાજ',
    VEGETABLES: 'શાકભાજી',
    FRUITS: 'ફળો',
    PULSES: 'કઠોળ',
    SPICES: 'મસાલા',
    OILSEEDS: 'તેલીબિયાં',
    DAIRY: 'ડેરી',
    ORGANIC_FERTILIZER: 'સેન્દ્રિય ખાતર',
    OTHER: 'અન્ય',
  },
  units: {
    KG: 'કિલો',
    G: 'ગ્રામ',
    QUINTAL: 'ક્વિન્ટલ',
    TON: 'ટન',
    LITER: 'લિટર',
    ML: 'મિલી',
    PIECE: 'નંગ',
    DOZEN: 'ડઝન',
    BUNCH: 'ઝૂડો',
  },
  grades: {
    PREMIUM: 'પ્રીમિયમ',
    GRADE_A: 'ગ્રેડ એ',
    STANDARD: 'સામાન્ય',
  },
};

const BN_PACK: VoiceLocalePack = {
  greeting: 'নমস্কার! ভয়েস চ্যাটের মাধ্যমে আপনার ফসলের বিবরণ যোগ করি।',
  questions: {
    cropName: { question: 'আপনার ফসল বা পণ্যের নাম কী?', hint: 'যেমন: "চাল", "গম", "টমেটো"' },
    cropCategory: { question: 'এটি কোন শ্রেণীর? শস্য, সবজি, ফল, ডাল, মশলা, নাকি দুগ্ধজাত?', hint: 'নিচে নির্বাচন করুন বা বলুন' },
    variety: { question: 'এই ফসলের জাত কী? না থাকলে "বাদ দিন" বলুন।', hint: 'যেমন: "দেশি", "হাইব্রিড", বা "Skip"' },
    stock: { question: 'আপনার কাছে মোট কত স্টক আছে এবং কোন এককে?', hint: 'যেমন: "500 কেজি", "10 কুইন্টাল"' },
    packTier: { question: 'কোন প্যাক সাইজ ও দামে বিক্রি করতে চান? যেমন: 5 কেজি 200 টাকা।', hint: 'যেমন: "5 কেজি 200 টাকা"' },
    qualityAndOrganic: { question: 'মান কী — প্রিমিয়াম, গ্রেড এ, নাকি সাধারণ — এবং এটি কি জৈব?', hint: 'যেমন: "গ্রেড এ জৈব" বা "Skip"' },
    description: { question: 'ফসলের সতেজতা বা চাষ সম্পর্কে কিছু বলুন, অথবা বাদ দিন।', hint: 'যেমন: "টাটকা ক্ষেতের ফসল"' },
  },
  ui: {
    chooseLanguage: 'ভাষা',
    restartChat: 'আবার শুরু করুন',
    autoSpeakOn: 'ভয়েস চালু',
    autoSpeakOff: 'ভয়েস বন্ধ',
    tapMic: 'কথা বলতে মাইক চাপুন',
    listening: 'শুনছি... এখন বলুন',
    inputPlaceholder: 'অথবা এখানে টাইপ করুন...',
    send: 'পাঠান',
    skip: 'বাদ দিন',
    skipped: 'বাদ দেওয়া হয়েছে',
    unsupportedMic: 'এই ব্রাউজারে মাইক কাজ করে না (Google Chrome ব্যবহার করুন)।',
    noLocalTtsVoice: 'নোট: আপনার ডিভাইসে বাংলা ভয়েস না থাকলে অডিও শোনা নাও যেতে পারে।',
    reviewAndPhotos: 'ছবি যোগ করুন ও ফর্ম দেখুন',
    publishNow: 'এখনই প্রকাশ করুন',
    listenSummary: 'বিবরণ শুনুন',
    summaryTitle: 'আপনার ফসলের বিবরণ',
    summarySpeechIntro: 'আপনার ফসলের বিবরণ প্রস্তুত:',
    summaryCompletePrompt: 'সব প্রশ্ন সম্পন্ন হয়েছে! নিচে আপনার ফসলের বিবরণ দেখুন।',
    confirmedPrefix: 'সংরক্ষিত',
    notProvided: 'উল্লেখ করা হয়নি',
    organicYes: 'হ্যাঁ (জৈব)',
    organicNo: 'না',
  },
  errors: {
    cropNameRequired: 'অনুগ্রহ করে ফসলের নাম বলুন বা লিখুন।',
    categoryUnrecognized: 'শ্রেণী বোঝা যায়নি। নিচে থেকে নির্বাচন করুন।',
    stockUnrecognized: 'পরিমাণ ও একক বলুন, যেমন: "500 কেজি"।',
    packUnrecognized: 'প্যাক পরিমাণ ও দাম দুটোই বলুন, যেমন: "5 কেজি 200 টাকা"।',
    qualityUnrecognized: 'প্রিমিয়াম, গ্রেড এ, জৈব বলুন বা বাদ দিন চাপুন।',
    micDenied: 'মাইক্রোফোনের অনুমতি দেওয়া হয়নি।',
    noSpeech: 'কোনো কথা শোনা যায়নি। আবার বলুন।',
    network: 'নেটওয়ার্ক সমস্যা।',
    genericSpeech: 'কথা বোঝা যায়নি। আবার চেষ্টা করুন বা টাইপ করুন।',
  },
  summaryLabels: {
    cropName: 'ফসলের নাম',
    category: 'শ্রেণী',
    variety: 'জাত',
    stock: 'মোট স্টক',
    packTier: 'প্যাক ও দাম',
    quality: 'মান',
    organic: 'জৈব',
    description: 'বিবরণ',
  },
  categories: {
    GRAINS: 'শস্য',
    VEGETABLES: 'সবজি',
    FRUITS: 'ফল',
    PULSES: 'ডাল',
    SPICES: 'মশলা',
    OILSEEDS: 'তৈলবীজ',
    DAIRY: 'দুগ্ধজাত',
    ORGANIC_FERTILIZER: 'জৈব সার',
    OTHER: 'অন্যান্য',
  },
  units: {
    KG: 'কেজি',
    G: 'গ্রাম',
    QUINTAL: 'কুইন্টাল',
    TON: 'টন',
    LITER: 'লিটার',
    ML: 'মিলি',
    PIECE: 'পিস',
    DOZEN: 'ডজন',
    BUNCH: 'আঁটি',
  },
  grades: {
    PREMIUM: 'প্রিমিয়াম',
    GRADE_A: 'গ্রেড এ',
    STANDARD: 'সাধারণ',
  },
};

const PA_PACK: VoiceLocalePack = {
  greeting: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਆਓ ਵੌਇਸ ਚੈਟ ਰਾਹੀਂ ਤੁਹਾਡੀ ਫ਼ਸਲ ਦੀ ਜਾਣਕਾਰੀ ਦਰਜ ਕਰੀਏ।',
  questions: {
    cropName: { question: 'ਤੁਹਾਡੀ ਫ਼ਸਲ ਜਾਂ ਉਤਪਾਦ ਦਾ ਨਾਮ ਕੀ ਹੈ?', hint: 'ਜਿਵੇਂ: "ਕਣਕ", "ਚੌਲ", "ਟਮਾਟਰ"' },
    cropCategory: { question: 'ਇਹ ਕਿਸ ਸ਼੍ਰੇਣੀ ਵਿੱਚ ਆਉਂਦਾ ਹੈ? ਅਨਾਜ, ਸਬਜ਼ੀ, ਫਲ, ਦਾਲਾਂ, ਮਸਾਲੇ, ਜਾਂ ਡੇਅਰੀ?', hint: 'ਹੇਠਾਂ ਚੁਣੋ ਜਾਂ ਬੋਲੋ' },
    variety: { question: 'ਇਸ ਫ਼ਸਲ ਦੀ ਕਿਸਮ ਕੀ ਹੈ? ਨਹੀਂ ਤਾਂ "ਛੱਡੋ" ਕਹੋ।', hint: 'ਜਿਵੇਂ: "ਦੇਸੀ", "ਹਾਈਬ੍ਰਿਡ", ਜਾਂ "Skip"' },
    stock: { question: 'ਤੁਹਾਡੇ ਕੋਲ ਕੁੱਲ ਕਿੰਨਾ ਸਟਾਕ ਹੈ ਅਤੇ ਕਿਸ ਯੂਨਿਟ ਵਿੱਚ?', hint: 'ਜਿਵੇਂ: "500 ਕਿਲੋ", "10 ਕੁਇੰਟਲ"' },
    packTier: { question: 'ਤੁਸੀਂ ਕਿਸ ਪੈਕ ਅਤੇ ਕੀਮਤ ਤੇ ਵੇਚਣਾ ਚਾਹੁੰਦੇ ਹੋ? ਜਿਵੇਂ: 5 ਕਿਲੋ 200 ਰੁਪਏ।', hint: 'ਜਿਵੇਂ: "5 ਕਿਲੋ 200 ਰੁਪਏ"' },
    qualityAndOrganic: { question: 'ਗੁਣਵੱਤਾ ਗ੍ਰੇਡ ਕੀ ਹੈ — ਪ੍ਰੀਮੀਅਮ, ਗ੍ਰੇਡ ਏ, ਜਾਂ ਸਧਾਰਨ — ਅਤੇ ਕੀ ਇਹ ਆਰਗੈਨਿਕ ਹੈ?', hint: 'ਜਿਵੇਂ: "ਗ੍ਰੇਡ ਏ ਆਰਗੈਨਿਕ" ਜਾਂ "Skip"' },
    description: { question: 'ਫ਼ਸਲ ਦੀ ਤਾਜ਼ਗੀ ਜਾਂ ਖੇਤੀ ਬਾਰੇ ਦੱਸੋ, ਜਾਂ ਛੱਡੋ ਦਬਾਓ।', hint: 'ਜਿਵੇਂ: "ਤਾਜ਼ੀ ਖੇਤ ਦੀ ਉਪਜ"' },
  },
  ui: {
    chooseLanguage: 'ਭਾਸ਼ਾ',
    restartChat: 'ਮੁੜ ਸ਼ੁਰੂ ਕਰੋ',
    autoSpeakOn: 'ਆਵਾਜ਼ ਚਾਲੂ',
    autoSpeakOff: 'ਆਵਾਜ਼ ਬੰਦ',
    tapMic: 'ਬੋਲਣ ਲਈ ਮਾਈਕ ਦਬਾਓ',
    listening: 'ਸੁਣ ਰਿਹਾ ਹੈ... ਹੁਣ ਬੋਲੋ',
    inputPlaceholder: 'ਜਾਂ ਇੱਥੇ ਟਾਈਪ ਕਰੋ...',
    send: 'ਭੇਜੋ',
    skip: 'ਛੱਡੋ',
    skipped: 'ਛੱਡਿਆ ਗਿਆ',
    unsupportedMic: 'ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਮਾਈਕ ਉਪਲਬਧ ਨਹੀਂ ਹੈ (Google Chrome ਵਰਤੋ)।',
    noLocalTtsVoice: 'ਨੋਟ: ਜੇ ਤੁਹਾਡੇ ਡਿਵਾਈਸ ਵਿੱਚ ਪੰਜਾਬੀ ਆਵਾਜ਼ ਨਹੀਂ ਹੈ ਤਾਂ ਆਡੀਓ ਸੁਣਾਈ ਨਹੀਂ ਦੇ ਸਕਦੀ।',
    reviewAndPhotos: 'ਫੋਟੋ ਜੋੜੋ ਤੇ ਫਾਰਮ ਵੇਖੋ',
    publishNow: 'ਹੁਣੇ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ',
    listenSummary: 'ਵੇਰਵਾ ਸੁਣੋ',
    summaryTitle: 'ਤੁਹਾਡੀ ਫ਼ਸਲ ਦਾ ਵੇਰਵਾ',
    summarySpeechIntro: 'ਤੁਹਾਡੀ ਫ਼ਸਲ ਦਾ ਵੇਰਵਾ ਤਿਆਰ ਹੈ:',
    summaryCompletePrompt: 'ਸਾਰੇ ਸਵਾਲ ਪੂਰੇ ਹੋ ਗਏ ਹਨ! ਹੇਠਾਂ ਵੇਰਵਾ ਵੇਖੋ।',
    confirmedPrefix: 'ਦਰਜ ਹੋਇਆ',
    notProvided: 'ਨਹੀਂ ਦੱਸਿਆ',
    organicYes: 'ਹਾਂ (ਆਰਗੈਨਿਕ)',
    organicNo: 'ਨਹੀਂ',
  },
  errors: {
    cropNameRequired: 'ਕਿਰਪਾ ਕਰਕੇ ਫ਼ਸਲ ਦਾ ਨਾਮ ਬੋਲੋ ਜਾਂ ਲਿਖੋ।',
    categoryUnrecognized: 'ਸ਼੍ਰੇਣੀ ਸਮਝ ਨਹੀਂ ਆਈ। ਹੇਠਾਂ ਤੋਂ ਚੁਣੋ।',
    stockUnrecognized: 'ਮਾਤਰਾ ਅਤੇ ਯੂਨਿਟ ਦੱਸੋ, ਜਿਵੇਂ: "500 ਕਿਲੋ"।',
    packUnrecognized: 'ਪੈਕ ਮਾਤਰਾ ਅਤੇ ਕੀਮਤ ਦੋਵੇਂ ਦੱਸੋ, ਜਿਵੇਂ: "5 ਕਿਲੋ 200 ਰੁਪਏ"।',
    qualityUnrecognized: 'ਪ੍ਰੀਮੀਅਮ, ਗ੍ਰੇਡ ਏ, ਆਰਗੈਨਿਕ ਬੋਲੋ ਜਾਂ ਛੱਡੋ ਦਬਾਓ।',
    micDenied: 'ਮਾਈਕ੍ਰੋਫੋਨ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਮਿਲੀ।',
    noSpeech: 'ਕੋਈ ਆਵਾਜ਼ ਨਹੀਂ ਸੁਣੀ। ਦੁਬਾਰਾ ਬੋਲੋ।',
    network: 'ਨੈੱਟਵਰਕ ਗਲਤੀ।',
    genericSpeech: 'ਆਵਾਜ਼ ਸਮਝ ਨਹੀਂ ਆਈ। ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ ਜਾਂ ਟਾਈਪ ਕਰੋ।',
  },
  summaryLabels: {
    cropName: 'ਫ਼ਸਲ ਦਾ ਨਾਮ',
    category: 'ਸ਼੍ਰੇਣੀ',
    variety: 'ਕਿਸਮ',
    stock: 'ਕੁੱਲ ਸਟਾਕ',
    packTier: 'ਪੈਕ ਤੇ ਕੀਮਤ',
    quality: 'ਗੁਣਵੱਤਾ',
    organic: 'ਆਰਗੈਨਿਕ',
    description: 'ਵੇਰਵਾ',
  },
  categories: {
    GRAINS: 'ਅਨਾਜ',
    VEGETABLES: 'ਸਬਜ਼ੀਆਂ',
    FRUITS: 'ਫਲ',
    PULSES: 'ਦਾਲਾਂ',
    SPICES: 'ਮਸਾਲੇ',
    OILSEEDS: 'ਤੇਲ ਬੀਜ',
    DAIRY: 'ਡੇਅਰੀ',
    ORGANIC_FERTILIZER: 'ਜੈਵਿਕ ਖਾਦ',
    OTHER: 'ਹੋਰ',
  },
  units: {
    KG: 'ਕਿਲੋ',
    G: 'ਗ੍ਰਾਮ',
    QUINTAL: 'ਕੁਇੰਟਲ',
    TON: 'ਟਨ',
    LITER: 'ਲੀਟਰ',
    ML: 'ਮਿਲੀ',
    PIECE: 'ਪੀਸ',
    DOZEN: 'ਦਰਜਨ',
    BUNCH: 'ਗੁੱਛਾ',
  },
  grades: {
    PREMIUM: 'ਪ੍ਰੀਮੀਅਮ',
    GRADE_A: 'ਗ੍ਰੇਡ ਏ',
    STANDARD: 'ਸਧਾਰਨ',
  },
};

const OR_PACK: VoiceLocalePack = {
  greeting: 'ନମସ୍କାର! ଭଏସ୍ ଚାଟ୍ ମାଧ୍ୟମରେ ଆପଣଙ୍କ ଫସଲର ବିବରଣୀ ଯୋଡ଼ିବା।',
  questions: {
    cropName: { question: 'ଆପଣଙ୍କ ଫସଲ କିମ୍ବା ଉତ୍ପାଦର ନାମ କଣ?', hint: 'ଯେପରି: "ଧାନ", "ଗହମ", "ଟମାଟୋ"' },
    cropCategory: { question: 'ଏହା କେଉଁ ବର୍ଗର? ଶସ୍ୟ, ପନିପରିବା, ଫଳ, ଡାଲି, ମସଲା, ନା ଦୁଗ୍ଧଜାତ?', hint: 'ତଳୁ ବାଛନ୍ତୁ କିମ୍ବା କୁହନ୍ତୁ' },
    variety: { question: 'ଏହି ଫସଲର କିସମ କଣ? ନଥିଲେ "ଛାଡ଼ନ୍ତୁ" କୁହନ୍ତୁ।', hint: 'ଯେପରି: "ଦେଶୀ", "ହାଇବ୍ରିଡ୍", କିମ୍ବା "Skip"' },
    stock: { question: 'ଆପଣଙ୍କ ପାଖରେ ମୋଟ କେତେ ଷ୍ଟକ୍ ଅଛି ଏବଂ କେଉଁ ଏକକରେ?', hint: 'ଯେପରି: "500 କିଲୋ", "10 କ୍ୱିଣ୍ଟାଲ୍"' },
    packTier: { question: 'ଆପଣ କେଉଁ ପ୍ୟାକ୍ ଏବଂ ଦାମରେ ବିକ୍ରି କରିବାକୁ ଚାହୁଁଛନ୍ତି? ଯେପରି: 5 କିଲୋ 200 ଟଙ୍କା।', hint: 'ଯେପରି: "5 କିଲୋ 200 ଟଙ୍କା"' },
    qualityAndOrganic: { question: 'ଗୁଣବତ୍ତା ଗ୍ରେଡ୍ କଣ — ପ୍ରିମିୟମ୍, ଗ୍ରେଡ୍ ଏ, ନା ସାଧାରଣ — ଏବଂ ଏହା ଜୈବିକ କି?', hint: 'ଯେପରି: "ଗ୍ରେଡ୍ ଏ ଜୈବିକ" କିମ୍ବା "Skip"' },
    description: { question: 'ଫସଲର ସତେଜତା କିମ୍ବା ଚାଷ ବିଷୟରେ କିଛି କୁହନ୍ତୁ, କିମ୍ବା ଛାଡ଼ନ୍ତୁ।', hint: 'ଯେପରି: "ତାଜା କ୍ଷେତ ଫସଲ"' },
  },
  ui: {
    chooseLanguage: 'ଭାଷା',
    restartChat: 'ପୁଣି ଆରମ୍ଭ କରନ୍ତୁ',
    autoSpeakOn: 'ଭଏସ୍ ଅନ୍',
    autoSpeakOff: 'ଭଏସ୍ ଅଫ୍',
    tapMic: 'କହିବା ପାଇଁ ମାଇକ୍ ଦବାନ୍ତୁ',
    listening: 'ଶୁଣୁଛି... ଏବେ କୁହନ୍ତୁ',
    inputPlaceholder: 'କିମ୍ବା ଏଠାରେ ଟାଇପ୍ କରନ୍ତୁ...',
    send: 'ପଠାନ୍ତୁ',
    skip: 'ଛାଡ଼ନ୍ତୁ',
    skipped: 'ଛଡ଼ାଗଲା',
    unsupportedMic: 'ଏହି ବ୍ରାଉଜରରେ ମାଇକ୍ ସମର୍ଥିତ ନୁହେଁ (Google Chrome ବ୍ୟବହାର କରନ୍ତୁ)।',
    noLocalTtsVoice: 'ଟିପ୍ପଣୀ: ଆପଣଙ୍କ ଡିଭାଇସରେ ଓଡ଼ିଆ ଭଏସ୍ ନଥିଲେ ଅଡିଓ ନଶୁଭିପାରେ।',
    reviewAndPhotos: 'ଫଟୋ ଯୋଡ଼ନ୍ତୁ ଓ ଫର୍ମ ଦେଖନ୍ତୁ',
    publishNow: 'ଏବେ ପ୍ରକାଶ କରନ୍ତୁ',
    listenSummary: 'ବିବରଣୀ ଶୁଣନ୍ତୁ',
    summaryTitle: 'ଆପଣଙ୍କ ଫସଲ ବିବରଣୀ',
    summarySpeechIntro: 'ଆପଣଙ୍କ ଫସଲ ବିବରଣୀ ପ୍ରସ୍ତୁତ:',
    summaryCompletePrompt: 'ସବୁ ପ୍ରଶ୍ନ ଶେଷ ହୋଇଛି! ତଳେ ବିବରଣୀ ଯାଞ୍ଚ କରନ୍ତୁ।',
    confirmedPrefix: 'ଦାଖଲ ହେଲା',
    notProvided: 'ଦିଆଯାଇନାହିଁ',
    organicYes: 'ହଁ (ଜୈବିକ)',
    organicNo: 'ନା',
  },
  errors: {
    cropNameRequired: 'ଦୟାକରି ଫସଲର ନାମ କୁହନ୍ତୁ କିମ୍ବା ଟାଇପ୍ କରନ୍ତୁ।',
    categoryUnrecognized: 'ବର୍ଗ ବୁଝିପାରିଲି ନାହିଁ। ତଳୁ ବାଛନ୍ତୁ।',
    stockUnrecognized: 'ପରିମାଣ ଏବଂ ଏକକ କୁହନ୍ତୁ, ଯେପରି: "500 କିଲୋ"।',
    packUnrecognized: 'ପ୍ୟାକ୍ ପରିମାଣ ଏବଂ ଦାମ୍ ଉଭୟ କୁହନ୍ତୁ, ଯେପରି: "5 କିଲୋ 200"।',
    qualityUnrecognized: 'ପ୍ରିମିୟମ୍, ଗ୍ରେಡ್ ଏ, ଜୈବିକ କୁହନ୍ତୁ କିମ୍ବା ଛାଡ଼ନ୍ତୁ।',
    micDenied: 'ମାଇକ୍ରୋଫୋନ୍ ଅନୁମତି ନାହିଁ।',
    noSpeech: 'କିଛି ଶୁଣାଗଲା ନାହିଁ। ପୁଣି କୁହନ୍ତୁ।',
    network: 'ନେଟୱାର୍କ ତ୍ରୁଟି।',
    genericSpeech: 'କଥା ବୁଝିପାରିଲି ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା ଟାଇପ୍ କରନ୍ତୁ।',
  },
  summaryLabels: {
    cropName: 'ଫସଲ ନାମ',
    category: 'ବର୍ଗ',
    variety: 'କିସମ',
    stock: 'ମୋଟ ଷ୍ଟକ୍',
    packTier: 'ପ୍ୟାକ୍ ଓ ଦାମ୍',
    quality: 'ଗୁଣବତ୍ତା',
    organic: 'ଜୈବିକ',
    description: 'ବିବରଣୀ',
  },
  categories: {
    GRAINS: 'ଶସ୍ୟ',
    VEGETABLES: 'ପନିପରିବା',
    FRUITS: 'ଫଳ',
    PULSES: 'ଡାଲି',
    SPICES: 'ମସଲା',
    OILSEEDS: 'ତୈଳବୀଜ',
    DAIRY: 'ଦୁଗ୍ଧଜାତ',
    ORGANIC_FERTILIZER: 'ଜୈବିକ ସାର',
    OTHER: 'ଅନ୍ୟାନ୍ୟ',
  },
  units: {
    KG: 'କିଲୋ',
    G: 'ଗ୍ରାମ୍',
    QUINTAL: 'କ୍ୱିଣ୍ଟାଲ୍',
    TON: 'ଟନ୍',
    LITER: 'ଲିଟର୍',
    ML: 'ମିଲି',
    PIECE: 'ପିସ୍',
    DOZEN: 'ଡଜନ୍',
    BUNCH: 'ବିଡ଼ା',
  },
  grades: {
    PREMIUM: 'ପ୍ରିମିୟମ୍',
    GRADE_A: 'ଗ୍ରେଡ୍ ଏ',
    STANDARD: 'ସାଧାରଣ',
  },
};

export const VOICE_LOCALE_PACKS: Record<VoiceLang, VoiceLocalePack> = {
  'hi-IN': HI_PACK,
  'en-IN': EN_PACK,
  'kn-IN': KN_PACK,
  'ml-IN': ML_PACK,
  'ta-IN': TA_PACK,
  'te-IN': TE_PACK,
  'mr-IN': MR_PACK,
  'gu-IN': GU_PACK,
  'bn-IN': BN_PACK,
  'pa-IN': PA_PACK,
  'or-IN': OR_PACK,
};

export interface VoiceSummaryData {
  cropName: string;
  cropCategory: CropCategory;
  variety: string;
  stockQuantity: string;
  stockUnit: CropUnit;
  packQuantity: string;
  packUnit: CropUnit | '';
  packPrice: string;
  qualityGrade: QualityGrade;
  isOrganic: boolean;
  description: string;
}

export function buildLocalizedSummaryLines(
  lang: VoiceLang,
  data: VoiceSummaryData,
): Array<{ label: string; value: string }> {
  const pack = VOICE_LOCALE_PACKS[lang] ?? EN_PACK;
  const unitLabel = pack.units[data.stockUnit] || data.stockUnit;
  const packUnitLabel = data.packUnit ? pack.units[data.packUnit] || data.packUnit : '';

  return [
    { label: pack.summaryLabels.cropName, value: data.cropName || pack.ui.notProvided },
    { label: pack.summaryLabels.category, value: pack.categories[data.cropCategory] || data.cropCategory },
    { label: pack.summaryLabels.variety, value: data.variety.trim() || pack.ui.notProvided },
    { label: pack.summaryLabels.stock, value: `${data.stockQuantity} ${unitLabel}`.trim() },
    {
      label: pack.summaryLabels.packTier,
      value: data.packQuantity && data.packPrice
        ? `${data.packQuantity} ${packUnitLabel} — ₹${data.packPrice}`
        : pack.ui.notProvided,
    },
    { label: pack.summaryLabels.quality, value: pack.grades[data.qualityGrade] || data.qualityGrade },
    { label: pack.summaryLabels.organic, value: data.isOrganic ? pack.ui.organicYes : pack.ui.organicNo },
    { label: pack.summaryLabels.description, value: data.description.trim() || pack.ui.notProvided },
  ];
}

export function buildLocalizedSummarySpeech(lang: VoiceLang, data: VoiceSummaryData): string {
  const pack = VOICE_LOCALE_PACKS[lang] ?? EN_PACK;
  const lines = buildLocalizedSummaryLines(lang, data)
    .filter((item) => item.value !== pack.ui.notProvided)
    .map((item) => `${item.label}: ${item.value}`);
  return `${pack.ui.summarySpeechIntro} ${lines.join('. ')}.`;
}
