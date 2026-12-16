import {describe, expect, it} from 'vitest';
import {formatConfidence, formatCorrectionValue, isKnownAttributeType} from './storeInfoAiCorrectionDisplay';
import {StoreInfoAiCorrectionValue} from '@/types/storeInfoAiCorrection';

describe('formatCorrectionValue', () => {
  it('메뉴는 이름·카테고리·수량·가격으로 보여준다', () => {
    expect(formatCorrectionValue({
      attributeType: 'MENU', name: '팥 붕어빵', count: 3, price: 2000, category: 'BUNGEOPPANG'
    })).toBe('팥 붕어빵 (BUNGEOPPANG) · 3개 2,000원');
    expect(formatCorrectionValue({attributeType: 'MENU', name: '슈크림'})).toBe('슈크림');
  });

  it('영업 요일은 HH:mm 시각을 보여주고, 시각이 없으면 안내 문구를 붙인다', () => {
    expect(formatCorrectionValue({
      attributeType: 'OPENING_DAY', dayOfTheWeek: 'MONDAY', startTime: '14:30', endTime: '20:00'
    })).toBe('월요일 14:30~20:00');
    expect(formatCorrectionValue({attributeType: 'OPENING_DAY', dayOfTheWeek: 'SUNDAY', startTime: null}))
      .toBe('일요일 (영업 시간 정보 없음)');
    expect(formatCorrectionValue({attributeType: 'OPENING_DAY', dayOfTheWeek: 'FRIDAY', endTime: '22:00'}))
      .toBe('금요일 ?~22:00');
  });

  it('결제 수단은 표시명으로 바꾼다', () => {
    expect(formatCorrectionValue({attributeType: 'PAYMENT_METHOD', paymentMethodType: 'CARD'})).toBe('카드');
  });

  it('값이 없거나 알 수 없는 attributeType이면 에러 없이 null', () => {
    expect(formatCorrectionValue(null)).toBeNull();
    expect(formatCorrectionValue(undefined)).toBeNull();
    expect(formatCorrectionValue({attributeType: 'UNKNOWN', a: 1} as StoreInfoAiCorrectionValue)).toBeNull();
  });
});

describe('isKnownAttributeType', () => {
  it('화면에서 해석하는 속성만 true', () => {
    expect(isKnownAttributeType('MENU')).toBe(true);
    expect(isKnownAttributeType('UNKNOWN')).toBe(false);
  });
});

describe('formatConfidence', () => {
  it('0~1 값을 백분율로 보여준다', () => {
    expect(formatConfidence(0.92)).toBe('92%');
  });
});
