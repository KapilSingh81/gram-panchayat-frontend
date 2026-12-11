import {
  buildLocalizedSummaryLines,
  buildLocalizedSummarySpeech,
  extractNumbersFromSpeech,
  isSkipCommand,
  parseSpokenCategory,
  parseSpokenCropIdentity,
  parseSpokenPackTier,
  parseSpokenQualityAndOrganic,
  parseSpokenStock,
  parseSpokenUnit,
} from './crop-voice-assistant';

describe('crop-voice-assistant parsers', () => {
  it('normalizes spoken Hindi and English crop names and infers category', () => {
    expect(parseSpokenCropIdentity('चावल')).toEqual({
      cropName: 'Rice (चावल)',
      inferredCategory: 'GRAINS',
    });
    expect(parseSpokenCropIdentity('rice')).toEqual({
      cropName: 'Rice (चावल)',
      inferredCategory: 'GRAINS',
    });
    expect(parseSpokenCropIdentity('टमाटर')).toEqual({
      cropName: 'Tomato (टमाटर)',
      inferredCategory: 'VEGETABLES',
    });
    expect(parseSpokenCropIdentity('sharbati wheat')).toEqual({
      cropName: 'Sharbati Wheat',
      inferredCategory: 'GRAINS',
    });
  });

  it('extracts numbers from digits, Devanagari numerals, and Hindi words', () => {
    expect(extractNumbersFromSpeech('500 किलो')).toEqual([500]);
    expect(extractNumbersFromSpeech('५०० किलो')).toEqual([500]);
    expect(extractNumbersFromSpeech('पांच सौ किलो')).toEqual([500]);
    expect(extractNumbersFromSpeech('5 किलो 200 रुपये')).toEqual([5, 200]);
    expect(extractNumbersFromSpeech('दो सौ पचास रुपये')).toEqual([250]);
  });

  it('parses spoken categories and units in Hindi and English', () => {
    expect(parseSpokenCategory('सब्ज़ी')).toBe('VEGETABLES');
    expect(parseSpokenCategory('Pulses and lentils')).toBe('PULSES');
    expect(parseSpokenUnit('10 क्विंटल')).toBe('QUINTAL');
    expect(parseSpokenUnit('50 liter')).toBe('LITER');
  });

  it('parses stock quantity and unit', () => {
    expect(parseSpokenStock('250 किलो')).toEqual({ quantity: '250', unit: 'KG' });
    expect(parseSpokenStock('12 quintal')).toEqual({ quantity: '12', unit: 'QUINTAL' });
  });

  it('parses pack tier quantity, unit, and price', () => {
    expect(parseSpokenPackTier('5 किलो 200 रुपये')).toEqual({
      quantity: '5',
      unit: 'KG',
      price: '200',
    });
    expect(parseSpokenPackTier('10 kg for 450')).toEqual({
      quantity: '10',
      unit: 'KG',
      price: '450',
    });
  });

  it('parses quality grade and organic flag', () => {
    expect(parseSpokenQualityAndOrganic('प्रीमियम और जैविक')).toEqual({
      qualityGrade: 'PREMIUM',
      isOrganic: true,
    });
    expect(parseSpokenQualityAndOrganic('Grade A')).toEqual({
      qualityGrade: 'GRADE_A',
      isOrganic: undefined,
    });
  });

  it('detects skip commands in Hindi, English, and regional languages', () => {
    expect(isSkipCommand('छोड़ें')).toBe(true);
    expect(isSkipCommand('skip')).toBe(true);
    expect(isSkipCommand('ಬಿಡಿ')).toBe(true);
    expect(isSkipCommand('ഒഴിവാക്കുക')).toBe(true);
    expect(isSkipCommand('Desi Wheat')).toBe(false);
  });

  it('parses Kannada and Malayalam crop, stock, pack tier, and builds localized summary', () => {
    expect(parseSpokenCropIdentity('ಅಕ್ಕಿ')).toEqual({
      cropName: 'Rice (चावल)',
      inferredCategory: 'GRAINS',
    });
    expect(parseSpokenCategory('പച്ചക്കറികൾ')).toBe('VEGETABLES');
    expect(parseSpokenStock('೫೦೦ ಕಿಲೋ')).toEqual({ quantity: '500', unit: 'KG' });
    expect(parseSpokenPackTier('5 കിലോ 200 രൂപ')).toEqual({
      quantity: '5',
      unit: 'KG',
      price: '200',
    });

    const knLines = buildLocalizedSummaryLines('kn-IN', {
      cropName: 'Rice',
      cropCategory: 'GRAINS',
      variety: 'Sona Masuri',
      stockQuantity: '500',
      stockUnit: 'KG',
      packQuantity: '5',
      packUnit: 'KG',
      packPrice: '200',
      qualityGrade: 'GRADE_A',
      isOrganic: true,
      description: '',
    });
    expect(knLines[0].label).toBe('ಬೆಳೆಯ ಹೆಸರು');
    expect(buildLocalizedSummarySpeech('kn-IN', {
      cropName: 'Rice',
      cropCategory: 'GRAINS',
      variety: '',
      stockQuantity: '500',
      stockUnit: 'KG',
      packQuantity: '5',
      packUnit: 'KG',
      packPrice: '200',
      qualityGrade: 'GRADE_A',
      isOrganic: false,
      description: '',
    })).toContain('ನಿಮ್ಮ ಬೆಳೆಯ ವಿವರಗಳು ಸಿದ್ಧವಾಗಿವೆ');
  });
});
