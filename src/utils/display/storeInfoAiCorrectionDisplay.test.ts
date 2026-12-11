import {describe, expect, it} from 'vitest';
import {formatConfidence, formatCorrectionValue} from './storeInfoAiCorrectionDisplay';

describe('formatCorrectionValue', () => {
  it('메뉴는 이름·카테고리·수량·가격으로 보여준다', () => {
    expect(formatCorrectionValue(
      'MENU', '{"name":"팥 붕어빵","count":3,"price":2000,"category":"BUNGEOPPANG"}', 'PROPOSED'
    )).toBe('팥 붕어빵 (BUNGEOPPANG) · 3개 2,000원');
  });

  it('영업 요일은 시간이 없으면 안내 문구를 붙인다', () => {
    expect(formatCorrectionValue(
      'OPENING_DAY', '{"dayOfTheWeek":"MONDAY","openingHours":{"startTime":"11:00","endTime":"20:00"}}', 'APPLIED'
    )).toBe('월요일 11:00~20:00');
    expect(formatCorrectionValue('OPENING_DAY', '{"dayOfTheWeek":"SUNDAY","openingHours":null}', 'PROPOSED'))
      .toBe('일요일 (영업 시간 정보 없음)');
  });

  it('결제 수단은 표시명으로 바꾼다', () => {
    expect(formatCorrectionValue('PAYMENT_METHOD', '{"paymentMethodType":"CARD"}', 'PROPOSED')).toBe('카드');
  });

  it('값이 없으면 null, 거절 항목·해석 불가 값은 원문 그대로 보여준다', () => {
    expect(formatCorrectionValue('MENU', null, 'PROPOSED')).toBeNull();
    expect(formatCorrectionValue('PAYMENT_METHOD', '{"paymentMethodType":"CARD"}', 'REJECTED'))
      .toBe('{"paymentMethodType":"CARD"}');
    expect(formatCorrectionValue('MENU', 'not-json', 'PROPOSED')).toBe('not-json');
    expect(formatCorrectionValue('UNKNOWN', '{"a":1}', 'PROPOSED')).toBe('{"a":1}');
  });
});

describe('formatConfidence', () => {
  it('0~1 값을 백분율로 보여준다', () => {
    expect(formatConfidence(0.92)).toBe('92%');
  });
});
