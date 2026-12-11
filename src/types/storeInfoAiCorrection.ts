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

export interface StoreInfoAiCorrectionItem {
  /** StoreAttributeType */
  attributeType: string;
  /** StoreInfoAiCorrectionAction */
  action: string;
  /** 분석 시점의 값 (JSON 문자열, 값이 없었으면 null) */
  before: string | null;
  /** 반영할 값 (JSON 문자열, 값을 삭제하는 제안이면 null) */
  after: string | null;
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
  promptId: string;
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
