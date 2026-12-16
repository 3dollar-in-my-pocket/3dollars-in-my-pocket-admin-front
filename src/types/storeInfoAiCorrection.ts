/** 보정 기록 상태 */
export const STORE_INFO_AI_CORRECTION_STATUS = {
  PENDING: 'PENDING',
  NO_PROPOSAL: 'NO_PROPOSAL',
  APPLIED: 'APPLIED',
  DISMISSED: 'DISMISSED',
} as const;

export type StoreInfoAiCorrectionStatus =
  typeof STORE_INFO_AI_CORRECTION_STATUS[keyof typeof STORE_INFO_AI_CORRECTION_STATUS];

/** 보정 항목 단위 결과 */
export const STORE_INFO_AI_CORRECTION_DECISION = {
  PROPOSED: 'PROPOSED',
  REJECTED: 'REJECTED',
  APPLIED: 'APPLIED',
  SKIPPED_CONCURRENT_UPDATE: 'SKIPPED_CONCURRENT_UPDATE',
} as const;

export type StoreInfoAiCorrectionDecision =
  typeof STORE_INFO_AI_CORRECTION_DECISION[keyof typeof STORE_INFO_AI_CORRECTION_DECISION];

/** 보정 대상 속성 (StoreAttributeType 중 화면에서 구조를 해석하는 값) */
export const STORE_ATTRIBUTE_TYPE = {
  MENU: 'MENU',
  OPENING_DAY: 'OPENING_DAY',
  PAYMENT_METHOD: 'PAYMENT_METHOD',
} as const;

/** GET /v1/enums 키 이름 */
export const STORE_INFO_AI_CORRECTION_ENUM_NAMES = {
  status: 'StoreInfoAiCorrectionStatus',
  decision: 'StoreInfoAiCorrectionDecision',
  action: 'StoreInfoAiCorrectionAction',
  attributeType: 'StoreAttributeType',
} as const;

export interface StoreInfoAiCorrectionImage {
  storeImageId: string;
  /** 이미지가 삭제됐으면 null */
  imageUrl: string | null;
}

/** before/after 값 객체 — 메뉴 1개 */
export interface StoreInfoAiCorrectionMenuValue {
  attributeType: typeof STORE_ATTRIBUTE_TYPE.MENU;
  name: string;
  count?: number | null;
  price?: number | null;
  /** 음식 카테고리 값 */
  category?: string | null;
}

/** before/after 값 객체 — 요일 1개의 영업 시각 */
export interface StoreInfoAiCorrectionOpeningDayValue {
  attributeType: typeof STORE_ATTRIBUTE_TYPE.OPENING_DAY;
  /** MONDAY 등 */
  dayOfTheWeek: string;
  /** HH:mm */
  startTime?: string | null;
  /** HH:mm */
  endTime?: string | null;
}

/** before/after 값 객체 — 결제 수단 1개 */
export interface StoreInfoAiCorrectionPaymentMethodValue {
  attributeType: typeof STORE_ATTRIBUTE_TYPE.PAYMENT_METHOD;
  /** CASH, CARD 등 */
  paymentMethodType: string;
}

/**
 * before/after 값 객체. attributeType으로 종류를 판별합니다.
 * 이후 보정 대상 속성이 늘 수 있으므로 알 수 없는 attributeType도 받을 수 있게 둡니다.
 */
export type StoreInfoAiCorrectionValue =
  | StoreInfoAiCorrectionMenuValue
  | StoreInfoAiCorrectionOpeningDayValue
  | StoreInfoAiCorrectionPaymentMethodValue
  | { attributeType: string; [key: string]: unknown };

export interface StoreInfoAiCorrectionItem {
  /** StoreAttributeType */
  attributeType: string;
  /** StoreInfoAiCorrectionAction */
  action: string;
  /** 분석 시점의 기존 값 (ADD이거나, 거절 항목에서 기존 값을 못 찾았으면 null) */
  before: StoreInfoAiCorrectionValue | null;
  /** 반영할 값 (REMOVE이거나 거절 항목이면 null) */
  after: StoreInfoAiCorrectionValue | null;
  /** AI 원본 제안 JSON 문자열 (REJECTED 항목에만 있음). 파싱하지 않고 그대로 보여줍니다. */
  rawSuggestion?: string | null;
  /** AI 신뢰도 0~1 */
  confidence: number;
  /** 근거 이미지 ID (images[].storeImageId 중 일부) */
  evidenceStoreImageIds: string[];
  decision: StoreInfoAiCorrectionDecision;
  /** decision이 REJECTED일 때만 값이 있음 */
  rejectReason: string | null;
}

/** StoreInfoAiCorrectionResponse — 가게 이미지 AI 분석이 만든 가게 정보 보정 기록 */
export interface StoreInfoAiCorrection {
  correctionId: string;
  storeId: string;
  /** 가게 조회 실패 시 null */
  storeName: string | null;
  status: StoreInfoAiCorrectionStatus;
  images: StoreInfoAiCorrectionImage[];
  /** NO_PROPOSAL이면 반영 대상 항목이 없을 수 있음 */
  items: StoreInfoAiCorrectionItem[];
  processedAdminId: string | null;
  processedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface StoreInfoAiCorrectionSearchParams {
  /** 생략하면 전체 상태 */
  status?: StoreInfoAiCorrectionStatus | null;
  /** 생략하면 전체 가게 */
  storeId?: string | null;
}
