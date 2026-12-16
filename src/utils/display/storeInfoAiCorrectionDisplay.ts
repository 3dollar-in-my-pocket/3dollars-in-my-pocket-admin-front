/**
 * 가게 정보 AI 보정 표시 로직
 *
 * 라벨은 GET /v1/enums 값을 우선 쓰고, 조회 전/실패 시 아래 기본 라벨로 보여줍니다.
 */

import {DAYS_OF_WEEK} from '@/utils/display/advertisementDisplay';
import {getPaymentMethodDisplayName} from '@/utils/display/storeDisplay';
import {
  STORE_ATTRIBUTE_TYPE,
  STORE_INFO_AI_CORRECTION_DECISION,
  STORE_INFO_AI_CORRECTION_STATUS,
  StoreInfoAiCorrectionDecision,
  StoreInfoAiCorrectionMenuValue,
  StoreInfoAiCorrectionOpeningDayValue,
  StoreInfoAiCorrectionPaymentMethodValue,
  StoreInfoAiCorrectionStatus,
  StoreInfoAiCorrectionValue
} from '@/types/storeInfoAiCorrection';

export const CORRECTION_STATUS_FALLBACK_LABELS: Record<StoreInfoAiCorrectionStatus, string> = {
  [STORE_INFO_AI_CORRECTION_STATUS.PENDING]: '반영 대기',
  [STORE_INFO_AI_CORRECTION_STATUS.NO_PROPOSAL]: '제안 없음',
  [STORE_INFO_AI_CORRECTION_STATUS.APPLIED]: '반영 처리됨',
  [STORE_INFO_AI_CORRECTION_STATUS.DISMISSED]: '미반영 처리됨',
};

export const CORRECTION_STATUS_BADGE_CLASS: Record<StoreInfoAiCorrectionStatus, string> = {
  [STORE_INFO_AI_CORRECTION_STATUS.PENDING]: 'text-bg-warning',
  [STORE_INFO_AI_CORRECTION_STATUS.NO_PROPOSAL]: 'text-bg-light border',
  [STORE_INFO_AI_CORRECTION_STATUS.APPLIED]: 'text-bg-success',
  [STORE_INFO_AI_CORRECTION_STATUS.DISMISSED]: 'text-bg-secondary',
};

export const CORRECTION_DECISION_FALLBACK_LABELS: Record<StoreInfoAiCorrectionDecision, string> = {
  [STORE_INFO_AI_CORRECTION_DECISION.PROPOSED]: '반영 제안',
  [STORE_INFO_AI_CORRECTION_DECISION.REJECTED]: '검증 실패',
  [STORE_INFO_AI_CORRECTION_DECISION.APPLIED]: '반영됨',
  [STORE_INFO_AI_CORRECTION_DECISION.SKIPPED_CONCURRENT_UPDATE]: '건너뜀 (분석 후 변경됨)',
};

export const CORRECTION_DECISION_BADGE: Record<StoreInfoAiCorrectionDecision, { className: string; icon: string }> = {
  [STORE_INFO_AI_CORRECTION_DECISION.PROPOSED]: {className: 'text-bg-primary', icon: 'bi-lightbulb'},
  [STORE_INFO_AI_CORRECTION_DECISION.REJECTED]: {className: 'text-bg-danger', icon: 'bi-x-octagon'},
  [STORE_INFO_AI_CORRECTION_DECISION.APPLIED]: {className: 'text-bg-success', icon: 'bi-check2-circle'},
  [STORE_INFO_AI_CORRECTION_DECISION.SKIPPED_CONCURRENT_UPDATE]: {
    className: 'text-bg-secondary',
    icon: 'bi-skip-forward'
  },
};

export const formatConfidence = (confidence: number): string => `${Math.round(confidence * 100)}%`;

const formatMenu = (value: StoreInfoAiCorrectionMenuValue): string => {
  const name = value.name || '메뉴명 없음';
  const category = value.category ? ` (${value.category})` : '';
  const price = value.price != null
    ? ` · ${value.count && value.count > 1 ? `${value.count}개 ` : ''}${Number(value.price).toLocaleString()}원`
    : '';
  return `${name}${category}${price}`;
};

const formatOpeningDay = (value: StoreInfoAiCorrectionOpeningDayValue): string => {
  const day = DAYS_OF_WEEK.find(({key}) => key === value.dayOfTheWeek);
  const dayLabel = day ? `${day.label}요일` : value.dayOfTheWeek || '요일 정보 없음';
  // 시각(HH:mm)은 null이거나 키가 생략될 수 있습니다.
  if (!value.startTime && !value.endTime) return `${dayLabel} (영업 시간 정보 없음)`;
  return `${dayLabel} ${value.startTime || '?'}~${value.endTime || '?'}`;
};

const KNOWN_ATTRIBUTE_TYPES: string[] = Object.values(STORE_ATTRIBUTE_TYPE);

/** 화면에서 before/after 값 객체를 해석할 수 있는 보정 대상 속성인지 */
export const isKnownAttributeType = (attributeType: string): boolean =>
  KNOWN_ATTRIBUTE_TYPES.includes(attributeType);

/**
 * 보정 항목의 before/after 값 객체를 읽기 쉬운 문구로 바꿉니다.
 * 값이 없거나, 알 수 없는 attributeType이면 에러 없이 null을 돌려줍니다.
 */
export const formatCorrectionValue = (value: StoreInfoAiCorrectionValue | null | undefined): string | null => {
  if (!value || typeof value !== 'object') return null;

  switch (value.attributeType) {
    case STORE_ATTRIBUTE_TYPE.MENU:
      return formatMenu(value as StoreInfoAiCorrectionMenuValue);
    case STORE_ATTRIBUTE_TYPE.OPENING_DAY:
      return formatOpeningDay(value as StoreInfoAiCorrectionOpeningDayValue);
    case STORE_ATTRIBUTE_TYPE.PAYMENT_METHOD: {
      const {paymentMethodType} = value as StoreInfoAiCorrectionPaymentMethodValue;
      return paymentMethodType ? getPaymentMethodDisplayName(paymentMethodType) : null;
    }
    default:
      return null;
  }
};
