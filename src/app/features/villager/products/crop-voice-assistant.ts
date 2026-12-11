import { CropCategory, CropUnit, QualityGrade } from '../services/villager-portal.service';
import {
  VoiceLang,
  VoiceStepKey,
  VOICE_LANGUAGE_OPTIONS,
  VOICE_LOCALE_PACKS,
  VoiceLocalePack,
  VoiceLanguageOption,
  VoiceSummaryData,
  buildLocalizedSummaryLines,
  buildLocalizedSummarySpeech,
} from './crop-voice-languages';

export type {
  VoiceLang,
  VoiceStepKey,
  VoiceLocalePack,
  VoiceLanguageOption,
  VoiceSummaryData,
};

export {
  VOICE_LANGUAGE_OPTIONS,
  VOICE_LOCALE_PACKS,
  buildLocalizedSummaryLines,
  buildLocalizedSummarySpeech,
};

export interface CropVoiceStep {
  key: VoiceStepKey;
  required: boolean;
}

export const CROP_VOICE_STEPS: CropVoiceStep[] = [
  { key: 'cropName', required: true },
  { key: 'cropCategory', required: true },
  { key: 'variety', required: false },
  { key: 'stock', required: true },
  { key: 'packTier', required: true },
  { key: 'qualityAndOrganic', required: false },
  { key: 'description', required: false },
];

const REGIONAL_DIGIT_ZERO_CODES = [
  0x0966, // Devanagari (Hindi / Marathi)
  0x09e6, // Bengali
  0x0a66, // Gurmukhi (Punjabi)
  0x0ae6, // Gujarati
  0x0b66, // Odia
  0x0be6, // Tamil
  0x0c66, // Telugu
  0x0ce6, // Kannada
  0x0d66, // Malayalam
];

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
  // Kannada / Malayalam / Tamil / Telugu common spoken number words
  'ಒಂದು': 1,
  'ಎರಡು': 2,
  'ಮೂರು': 3,
  'ನಾಲ್ಕು': 4,
  'ಐದು': 5,
  'ಹತ್ತು': 10,
  'ನೂರು': 100,
  'ഒന്ന്': 1,
  'രണ്ട്': 2,
  'മൂന്ന്': 3,
  'നാല്': 4,
  'അഞ്ച്': 5,
  'പത്ത്': 10,
  'ഒരു': 1,
  'രണ്ടു': 2,
  'ഒന്നു': 1,
  'നൂറ്': 100,
  'ஒன்று': 1,
  'இரண்டு': 2,
  'மூன்று': 3,
  'நான்கு': 4,
  'ஐந்து': 5,
  'பத்து': 10,
  'ஒரு': 1,
  'ఒకటి': 1,
  'రెండు': 2,
  'మూడు': 3,
  'నాలుగు': 4,
  'ఐదు': 5,
  'పది': 10,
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
  { keywords: ['चावल', 'धान', 'chawal', 'dhan', 'rice', 'ಅಕ್ಕಿ', 'ഭക്ഷ്യ', 'അരി', 'அரிசி', 'బియ్యం', 'వరి', 'तांदूळ', 'ચોખા', 'চাল', 'ਚੌਲ', 'ଚାଉଳ', 'ଧାନ'], label: 'Rice (चावल)', category: 'GRAINS' },
  { keywords: ['गेहूं', 'गेहूँ', 'gehu', 'gehun', 'wheat', 'ಗೋಧಿ', 'ഗോതമ്പ്', 'கோதுமை', 'గోధుమ', 'गहू', 'ઘઉં', 'গম', 'ਕਣਕ', 'ଗହମ'], label: 'Wheat (गेहूँ)', category: 'GRAINS' },
  { keywords: ['मक्का', 'भुट्टा', 'makka', 'maize', 'corn', 'ಮೆಕ್ಕೆಜೋಳ', 'ചോളം', 'மக்காச்சோளம்', 'మొక్కజొన్న', 'मका', 'મકાઈ', 'ভুট্টা', 'ਮੱਕੀ', 'ମକା'], label: 'Maize / Corn (मक्का)', category: 'GRAINS' },
  { keywords: ['बाजरा', 'bajra', 'millet', 'ಸಜ್ಜೆ', 'കമ്പം', 'கம்பு', 'సజ్జలు', 'बाजरी', 'બાજરી', 'বাজরা'], label: 'Bajra Millet (बाजरा)', category: 'GRAINS' },
  { keywords: ['ज्वार', 'jowar', 'ಜೋಳ', 'ചോളം', 'జొన్న', 'ज्वारी', 'જુવાર'], label: 'Jowar (ज्वार)', category: 'GRAINS' },
  { keywords: ['आलू', 'aloo', 'alu', 'potato', 'ಆಲೂಗಡ್ಡೆ', 'ഉരുളക്കിഴങ്ങ്', 'உருளைக்கிழங்கு', 'బంగాళదుంప', 'बटाटा', 'બટાકા', 'আলু', 'ਆਲੂ', 'ଆଳୁ'], label: 'Potato (आलू)', category: 'VEGETABLES' },
  { keywords: ['टमाटर', 'tamatar', 'tomato', 'ಟೊಮೆಟೊ', 'ಟೊಮೇಟೊ', 'തക്കാളി', 'தக்காளி', 'టమాటా', 'टमाटे', 'टोमॅटो', 'ટામેટા', 'টমেটো', 'ਟਮਾਟਰ', 'ଟମାଟୋ'], label: 'Tomato (टमाटर)', category: 'VEGETABLES' },
  { keywords: ['प्याज', 'प्याज़', 'pyaj', 'pyaz', 'onion', 'ಈರುಳ್ಳಿ', 'ഉള്ളി', 'സവാള', 'வெங்காயம்', 'ఉల్లిపాయ', 'कांदा', 'ડુંગળી', 'পেঁয়াজ', 'ਪਿਆਜ਼', 'ପିଆଜ'], label: 'Onion (प्याज)', category: 'VEGETABLES' },
  { keywords: ['गोभी', 'फूलगोभी', 'पत्तागोभी', 'gobhi', 'cauliflower', 'ಹೂಕೋಸು', 'ಕೋಸುಗಡ್ಡೆ', 'കോളിഫ്ലവർ', 'காலிஃபிளவர்', 'फ्लॉवर', 'ફ્લાવર', 'ফুলকপি', 'ਫੁੱਲ ਗੋਭੀ', 'ଫୁଲକୋବି'], label: 'Cauliflower (गोभी)', category: 'VEGETABLES' },
  { keywords: ['भिंडी', 'bhindi', 'okra', 'ಬೆಂಡೆಕಾಯಿ', 'വെണ്ടക്ക', 'വെണ്ടയ്ക്ക', 'வெண்டைக்காய்', 'బెండకాయ', 'भेंडी', 'ભીંડા', 'ঢেঁড়স', 'ਭਿੰਡੀ', 'ଭେଣ୍ଡି'], label: 'Okra / Bhindi (भिंडी)', category: 'VEGETABLES' },
  { keywords: ['बैंगन', 'baingan', 'brinjal', 'ಬದನೆಕಾಯಿ', 'വഴുതനങ്ങ', 'கத்திரிக்காய்', 'వంకాయ', 'वांगे', 'રીંગણ', 'বেগুন', 'ਬੈਂਗਣ', 'ବାଇଗଣ'], label: 'Brinjal (बैंगन)', category: 'VEGETABLES' },
  { keywords: ['पालक', 'palak', 'spinach', 'ಪಾಲಕ್', 'ചീര', 'கீரை', 'పాలకూర', 'पालक', 'પાલક', 'পালং', 'ਪਾਲਕ', 'ପାଳଙ୍ଗ'], label: 'Spinach (पालक)', category: 'VEGETABLES' },
  { keywords: ['मटर', 'matar', 'peas', 'ಬಟಾಣಿ', 'പട്ടാണി', 'பட்டாணி', 'బఠానీ', 'मटार', 'વટાણા', 'মটরশুঁটি', 'ਮਟਰ', 'ମଟର'], label: 'Green Peas (मटर)', category: 'VEGETABLES' },
  { keywords: ['मिर्च', 'mirch', 'chilli', 'chili', 'ಮೆಣಸಿನಕಾಯಿ', 'മുളക്', 'மிளகாய்', 'మిరప', 'मिरची', 'મરચા', 'মরিচ', 'ਮਿਰਚ', 'ଲଙ୍କା'], label: 'Chilli (मिर्च)', category: 'SPICES' },
  { keywords: ['हल्दी', 'haldi', 'turmeric', 'ಅರಿಶಿನ', 'മഞ്ഞൾ', 'மஞ்சள்', 'పసుపు', 'हळद', 'હળદર', 'হলুদ', 'ਹਲਦੀ', 'ହଳଦୀ'], label: 'Turmeric (हल्दी)', category: 'SPICES' },
  { keywords: ['अदरक', 'adrak', 'ginger', 'ಶುಂಠಿ', 'ഇഞ്ചി', 'இஞ்சி', 'అల్లం', 'आले', 'આદુ', 'আদা', 'ਅਦਰਕ', 'ଅଦା'], label: 'Ginger (अदरक)', category: 'SPICES' },
  { keywords: ['लहसुन', 'lahsun', 'garlic', 'ಬೆಳ್ಳುಳ್ಳಿ', 'വെളുത്തുള്ളി', 'பூண்டு', 'వెల్లుల్లి', 'लसूण', 'લસણ', 'রসুন', 'ਲਸਣ', 'ରସୁଣ'], label: 'Garlic (लहसुन)', category: 'SPICES' },
  { keywords: ['धनिया', 'dhaniya', 'coriander', 'ಕೊತ್ತಂಬರಿ', 'മല്ലി', 'கொத்தமல்லி', 'కొత్తిమీర', 'कोथिंबीर', 'ધાણા', 'ধনে', 'ਧਨੀਆ', 'ଧନିଆ'], label: 'Coriander (धनिया)', category: 'SPICES' },
  { keywords: ['जीरा', 'jeera', 'cumin', 'ಜೀರಿಗೆ', 'ജീരകം', 'சீரகம்', 'జీలకర్ర', 'जिरे', 'જીરું', 'জিরা', 'ਜੀਰਾ', 'ଜିରା'], label: 'Cumin (जीरा)', category: 'SPICES' },
  { keywords: ['अरहर', 'तूर', 'arhar', 'toor', 'ತೊಗರಿ', 'തുവര', 'துவரம்', 'కంది', 'तूर', 'તુવેর', 'অড়হর', 'ਅਰਹਰ', 'ହରଡ଼'], label: 'Toor Dal (अरहर दाल)', category: 'PULSES' },
  { keywords: ['मूंग', 'moong', 'mung', 'ಹೆಸರು', 'ചെറുപയർ', 'பாசிப்பயறு', 'పెసర', 'मूग', 'મગ', 'মুগ', 'ਮੂੰਗੀ', 'ମୁଗ'], label: 'Moong Dal (मूंग)', category: 'PULSES' },
  { keywords: ['चना', 'chana', 'chickpea', 'ಕಡಲೆ', 'കടല', 'கொண்டைக்கடலை', 'శనగ', 'हरभरा', 'ચણા', 'ছোলা', 'ਛੋਲੇ', 'ବୁଟ'], label: 'Chana / Chickpea (चना)', category: 'PULSES' },
  { keywords: ['मसूर', 'masoor', 'ಮಸೂರ್', 'മസൂർ', 'மசூர்', 'मसूर', 'મસૂર', 'মসুর', 'ਮਸਰ', 'ମସୁର'], label: 'Masoor Dal (मसूर)', category: 'PULSES' },
  { keywords: ['उड़द', 'urad', 'ಉದ್ದು', 'ഉഴുന്ന്', 'உளுந்து', 'మినుము', 'उडीद', 'અડદ', 'কলাই', 'ਮਾਂਹ', 'ବିରି'], label: 'Urad Dal (उड़द)', category: 'PULSES' },
  { keywords: ['सरसों', 'sarson', 'mustard', 'ಸಾಸಿವೆ', 'കടുക്', 'கடுகு', 'ఆవాలు', 'मोहरी', 'રાઈ', 'সরিষা', 'ਸਰ੍ਹੋਂ', 'ସୋରିଷ'], label: 'Mustard (सरसों)', category: 'OILSEEDS' },
  { keywords: ['सोयाबीन', 'soybean', 'soya', 'ಸೋಯಾಬೀನ್', 'സോയാബീൻ', 'സോയ', 'सोयाबीन', 'સોયાબીન', 'সয়াবিন', 'ਸੋਇਆਬੀਨ', 'ସୋୟାବିନ୍'], label: 'Soybean (सोयाबीन)', category: 'OILSEEDS' },
  { keywords: ['मूंगफली', 'mungfali', 'peanut', 'groundnut', 'ಶೇಂಗಾ', 'ಕಡಲೆಕಾಯಿ', 'നിലക്കടല', 'நிலக்கடலை', 'వేరుశనగ', 'शेंगदाणे', 'મગફળી', 'চিনাবাদাম', 'ਮੂੰਗਫਲੀ', 'ଚିନାବାଦାମ'], label: 'Groundnut (मूंगफली)', category: 'OILSEEDS' },
  { keywords: ['आम', 'aam', 'mango', 'ಮಾವು', 'മാങ്ങ', 'മാമ്പഴം', 'மாம்பழம்', 'మామిడి', 'आंबा', 'કેરી', 'আম', 'ਅੰਬ', 'ଆମ୍ବ'], label: 'Mango (आम)', category: 'FRUITS' },
  { keywords: ['केला', 'kela', 'banana', 'ಬಾಳೆಹಣ್ಣು', 'വാഴപ്പഴം', 'പഴം', 'வாழைப்பழம்', 'అరటి', 'केळी', 'કેળા', 'কলা', 'ਕੇਲਾ', 'କଦଳୀ'], label: 'Banana (केला)', category: 'FRUITS' },
  { keywords: ['सेब', 'seb', 'apple', 'ಸೇಬು', 'ആപ്പിൾ', 'ஆப்பிள்', 'ఆపిల్', 'सफरचंद', 'સફરજન', 'আপেল', 'ਸੇਬ', 'ସେଓ'], label: 'Apple (सेब)', category: 'FRUITS' },
  { keywords: ['अमरूद', 'amrud', 'guava', 'ಸೀಬೆ', 'പേരയ്ക്ക', 'கொய்யா', 'జామ', 'पेरू', 'જામફળ', 'পেয়ারা', 'ਅਮਰੂਦ', 'ପିଜୁଳି'], label: 'Guava (अमरूद)', category: 'FRUITS' },
  { keywords: ['पपीता', 'papita', 'papaya', 'ಪಪ್ಪಾಯಿ', 'പപ്പായ', 'பப்பாளி', 'బొప్పాయి', 'पपई', 'પપૈયા', 'পেঁপে', 'ਪਪੀਤਾ', 'ଅମୃତଭଣ୍ଡା'], label: 'Papaya (पपीता)', category: 'FRUITS' },
  { keywords: ['दूध', 'doodh', 'dudh', 'milk', 'ಹಾಲು', 'പാൽ', 'பால்', 'పాలు', 'दूध', 'દૂધ', 'দুধ', 'ਦੁੱਧ', 'କ୍ଷୀର'], label: 'Fresh Milk (दूध)', category: 'DAIRY' },
  { keywords: ['घी', 'ghee', 'ತುಪ್ಪ', 'നെയ്യ്', 'நெய்', 'నెయ్యి', 'तूप', 'ઘી', 'ঘি', 'ਘਿਓ', 'ଘିଅ'], label: 'Desi Ghee (घी)', category: 'DAIRY' },
  { keywords: ['पनीर', 'paneer', 'ಪನ್ನೀರ್', 'പനീർ', 'பன்னீர்', 'పనీర్', 'पनीर', 'પનીર', 'পনির', 'ਪਨੀਰ', 'ପନିର୍'], label: 'Paneer (पनीर)', category: 'DAIRY' },
  { keywords: ['दही', 'dahi', 'curd', 'ಮೊಸರು', 'തൈര്', 'தயிர்', 'పెరుగు', 'दही', 'દહીં', 'দই', 'ਦਹੀਂ', 'ଦହି'], label: 'Curd (दही)', category: 'DAIRY' },
  { keywords: ['खाद', 'khad', 'compost', 'manure', 'vermicompost', 'ಗೊಬ್ಬರ', 'വളം', 'உரம்', 'ఎరువు', 'खत', 'ખાતર', 'সার', 'ਖਾਦ', 'ସାର'], label: 'Organic Manure (जैविक खाद)', category: 'ORGANIC_FERTILIZER' },
];

const CATEGORY_KEYWORDS: Array<{ category: CropCategory; keywords: string[] }> = [
  {
    category: 'GRAINS',
    keywords: [
      'grain', 'grains', 'cereal', 'cereals', 'अनाज', 'नाज', 'धान', 'गेहूं', 'गेहूँ', 'चावल', 'मक्का', 'बाजरा',
      'ಧಾನ್ಯ', 'ಧಾನ್ಯಗಳು', 'ധാന്യം', 'ധാന്യങ്ങൾ', 'தானியம்', 'தானியங்கள்', 'ధాన్యం', 'ధాన్యాలు',
      'धान्य', 'અનાજ', 'শস্য', 'ਅਨਾਜ', 'ଶସ୍ୟ',
    ],
  },
  {
    category: 'VEGETABLES',
    keywords: [
      'vegetable', 'vegetables', 'veggie', 'sabji', 'sabzi', 'सब्जी', 'सब्ज़ी', 'भाजी', 'तरकारी',
      'ತರಕಾರಿ', 'ತರಕಾರಿಗಳು', 'പച്ചക്കറി', 'പച്ചക്കറികൾ', 'காய்கறி', 'காய்கறிகள்', 'కూరగాయ', 'కూరగాయలు',
      'भाजीपाला', 'શાકભાજી', 'সবজি', 'ਸਬਜ਼ੀ', 'ਸਬਜ਼ੀਆਂ', 'ପନିପରିବା',
    ],
  },
  {
    category: 'FRUITS',
    keywords: [
      'fruit', 'fruits', 'phal', 'fal', 'फल',
      'ಹಣ್ಣು', 'ಹಣ್ಣುಗಳು', 'പഴം', 'പഴങ്ങൾ', 'பழம்', 'பழங்கள்', 'పండు', 'పండ్లు',
      'फळे', 'ફળ', 'ફળો', 'ফল', 'ਫਲ', 'ଫଳ',
    ],
  },
  {
    category: 'PULSES',
    keywords: [
      'pulse', 'pulses', 'lentil', 'lentils', 'dal', 'daal', 'दाल', 'दालें', 'दलहन',
      'ಬೇಳೆ', 'ಬೇಳೆಕಾಳು', 'പയർ', 'പയറുവർഗ്ഗം', 'பருப்பு', 'పప్పు', 'పప్పులు',
      'डाळ', 'डाळी', 'કઠોળ', 'ডাল', 'ਦਾਲ', 'ਦਾਲਾਂ', 'ଡାଲି',
    ],
  },
  {
    category: 'SPICES',
    keywords: [
      'spice', 'spices', 'herb', 'herbs', 'masala', 'masale', 'मसाला', 'मसाले',
      'ಮಸಾಲೆ', 'സുഗന്ധവ്യഞ്ജനം', 'മസാല', 'மசாலா', 'మసాలా', 'సుగంధ',
      'मसाले', 'મસાલા', 'মশলা', 'ਮਸਾਲੇ', 'ମସଲା',
    ],
  },
  {
    category: 'OILSEEDS',
    keywords: [
      'oilseed', 'oilseeds', 'oil', 'tilhan', 'तिलहन', 'सरसों', 'तेल',
      'ಎಣ್ಣೆಬೀಜ', 'എണ്ണക്കുരു', 'எண்ணெய்', 'నూనె', 'तेलबिया', 'તેલીબિયાં', 'তৈলবীজ', 'ਤੇਲ ਬੀਜ', 'ତୈଳବୀଜ',
    ],
  },
  {
    category: 'DAIRY',
    keywords: [
      'dairy', 'milk', 'ghee', 'paneer', 'डेयरी', 'दूध', 'घी',
      'ಡೈರಿ', 'ಹಾಲು', 'പാൽ', 'പാലുൽപ്പന്നം', 'பால்', 'డెయిరీ', 'పాలు',
      'दुग्धजन्य', 'ડેરી', 'দুগ্ধ', 'ਡੇਅਰੀ', 'ଦୁଗ୍ଧ',
    ],
  },
  {
    category: 'ORGANIC_FERTILIZER',
    keywords: [
      'fertilizer', 'manure', 'compost', 'seed', 'seeds', 'खाद', 'बीज', 'उर्वरक',
      'ಗೊಬ್ಬರ', 'വളം', 'உரம்', 'ఎరువు', 'खत', 'ખાતર', 'সার', 'ਖਾਦ', 'ସାର',
    ],
  },
  {
    category: 'OTHER',
    keywords: ['other', 'अन्य', 'दूसरा', 'ಇತರೆ', 'മറ്റുള്ളവ', 'மற்றவை', 'ఇతర', 'इतर', 'અન્ય', 'অন্যান্য', 'ਹੋਰ', 'ଅନ୍ୟ'],
  },
];

const UNIT_KEYWORDS: Array<{ unit: CropUnit; keywords: string[] }> = [
  {
    unit: 'QUINTAL',
    keywords: ['quintal', 'kwintal', 'क्विंटल', 'कुंतल', 'कंटल', 'ಕ್ವಿಂಟಾಲ್', 'ക്വിന്റൽ', 'குவிண்டால்', 'క్వింటాల్', 'ક્વિન્ટલ', 'কুইন্টাল', 'ਕੁਇੰਟਲ', 'କ୍ୱିଣ୍ଟାଲ୍'],
  },
  {
    unit: 'TON',
    keywords: ['ton', 'tonne', 'tons', 'टन', 'ಟನ್', 'ടൺ', 'டன்', 'టన్', 'టన్ను', 'ટન', 'টন', 'ਟਨ', 'ଟନ୍'],
  },
  {
    unit: 'KG',
    keywords: [
      'kilogram', 'kilograms', 'kilo', 'kg', 'kgs', 'किलो', 'किलोग्राम', 'केजी',
      'ಕಿಲೋ', 'ಕೆಜಿ', 'കിലോ', 'കിലോഗ്രാം', 'கிலோ', 'కిలో', 'కిలోలు', 'ಕೆ.ಜಿ',
      'કિલો', 'কেজি', 'ਕਿਲੋ', 'କିଲୋ',
    ],
  },
  {
    unit: 'G',
    keywords: ['gram', 'grams', 'gm', 'gms', 'ग्राम', 'ಗ್ರಾಂ', 'ഗ്രാം', 'கிராம்', 'గ్రాము', 'ಗ್ರಾಮ್', 'ग्रेम', 'ગ્રામ', 'গ্রাম', 'ਗ੍ਰਾਮ', 'ଗ୍ରାମ୍'],
  },
  {
    unit: 'LITER',
    keywords: ['liter', 'liters', 'litre', 'litres', 'ltr', 'लीटर', 'लिटर', 'ಲೀಟರ್', 'ലിറ്റർ', 'லிட்டர்', 'లీటర్', 'લિટર', 'লিটার', 'ਲੀਟਰ', 'ଲିଟର୍'],
  },
  {
    unit: 'ML',
    keywords: ['milliliter', 'ml', 'मिलीलीटर', 'एमएल', 'ಮಿಲಿ', 'മില്ലി', 'மிலி', 'మి.లీ', 'મિલી', 'মিলি', 'ਮਿਲੀ', 'ମିଲି'],
  },
  {
    unit: 'DOZEN',
    keywords: ['dozen', 'darjan', 'दर्जन', 'ಡಜನ್', 'ഡസൻ', 'டஜன்', 'డజను', 'डझन', 'ડઝન', 'ডজন', 'ਦਰਜਨ', 'ଡଜନ୍'],
  },
  {
    unit: 'BUNCH',
    keywords: ['bunch', 'bunches', 'guchha', 'gaddi', 'गुच्छा', 'गड्डी', 'ಗೊಂಚಲು', 'കുല', 'கட்டு', 'కట్ట', 'जुडी', 'ઝૂડો', 'আঁটি', 'ਗੁੱਛਾ', 'ବିଡ଼ା'],
  },
  {
    unit: 'PIECE',
    keywords: ['piece', 'pieces', 'pcs', 'nag', 'पीस', 'नग', 'ತುಂಡು', 'എണ്ണം', 'எண்ணிக்கை', 'పీస్', 'नग', 'નંગ', 'পিস', 'ਪੀਸ', 'ପିସ୍'],
  },
];

export function normalizeDigits(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    let replaced: string | null = null;
    for (const base of REGIONAL_DIGIT_ZERO_CODES) {
      if (code >= base && code <= base + 9) {
        replaced = String(code - base);
        break;
      }
    }
    out += replaced ?? text[i];
  }
  return out;
}

/**
 * Extracts numeric values from text containing Arabic numerals, Indian script digits,
 * or common Hindi/English/regional number words (e.g., "पांच सौ" -> [500]).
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
  const text = rawText.trim().toLowerCase().replace(/[।.,!?]+$/g, '');
  if (!text) return false;
  return /^(skip|next|pass|none|छोड़ें|छोड़े|छोड़ो|छोड़ दो|आगे|आगे बढ़ें|नहीं|कुछ नहीं|ಬಿಡಿ|ഒഴിവാക്കുക|തവിര്|தவிர்|వదిలేయండి|सोडा|છોડો|বাদ দিন|ਛੱਡੋ|ଛାଡ଼ନ୍ତୁ)$/.test(
    text,
  );
}

export function parseSpokenCropIdentity(rawText: string): {
  cropName: string;
  inferredCategory?: CropCategory;
} {
  const cleaned = rawText.trim().replace(/[।.!?]+$/g, '');
  const lower = cleaned.toLowerCase();

  for (const entry of CROP_TRANSLATION_MAP) {
    if (entry.keywords.some((kw) => lower === kw || lower.includes(kw))) {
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
    const mentionsMoney =
      /(rupee|rupees|rs|inr|रुपये|रुपए|रुपया|पैसा|पैसे|ರೂಪಾಯಿ|രൂപ|ரூபாய்|రూపాయలు|रुपये|રૂપિયા|টাকা|ਰੁਪਏ|ଟଙ୍କା)/.test(
        lower,
      ) && !unit;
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

  if (
    /(premium|export|प्रीमियम|बेस्ट|उत्तम|अव्वल|ಪ್ರೀಮಿಯಂ|പ്രീമിയം|பிரீமியம்|ప్రీమియం|प्रीमियम|પ્રીમિયમ|প্রিমিয়াম|ਪ੍ਰੀਮੀਅਮ|ପ୍ରିମିୟମ୍)/.test(
      lower,
    )
  ) {
    qualityGrade = 'PREMIUM';
  } else if (
    /(grade a|grade-a|a grade|ग्रेड ए|ए ग्रेड|फर्स्ट|बढ़िया|अच्छा|ಗ್ರೇಡ್ ಎ|ഗ്രേഡ് എ|கிரேடு ஏ|గ్రేడ్ ఏ|ग्रेड ए|ગ્રેડ એ|গ্রেড এ|ਗ੍ਰੇਡ ਏ|ଗ୍ରେଡ୍ ଏ)/.test(
      lower,
    )
  ) {
    qualityGrade = 'GRADE_A';
  } else if (
    /(standard|normal|सामान्य|स्टैंडर्ड|मध्यम|ಸಾಮಾನ್ಯ|സാധാരണ|சாதாரணம்|సాధారణ|सामान्य|સામાન્ય|সাধারণ|ਸਧਾਰਨ|ସାଧାରଣ)/.test(
      lower,
    )
  ) {
    qualityGrade = 'STANDARD';
  }

  if (/(non organic|not organic|नॉन ऑर्गेनिक|रासायनिक|जैविक नहीं)/.test(lower)) {
    isOrganic = false;
  } else if (
    /(organic|जैविक|ऑर्गेनिक|प्राकृतिक|बिना खाद|बिना केमिकल|ಸಾವಯವ|ജൈവം|ജൈവ|இயற்கை|సేంద్రీయం|ఆర్గానిక్|सेंद्रिय|ઓર્ગેનિક|સેન્દ્રિય|জৈব|ਆਰਗੈਨਿਕ|ਜੈਵਿਕ|ଜୈବିକ)/.test(
      lower,
    )
  ) {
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

export function findSpeechVoiceForLang(lang: VoiceLang): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const exact = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase());
  if (exact) return exact;

  const prefix = lang.slice(0, 2).toLowerCase();
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ?? null;
}

export function hasSpeechVoiceForLang(lang: VoiceLang): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  const voices = window.speechSynthesis.getVoices();
  // When browser hasn't populated voices yet (empty array), avoid false warning
  if (!voices.length) return true;
  return Boolean(findSpeechVoiceForLang(lang));
}

export function speakPrompt(text: string, lang: VoiceLang): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95;

    const matched = findSpeechVoiceForLang(lang);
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
