// Store related type definitions and constants
import {Address, Location, Writer} from './domain';
import type {StoreImage} from './storeImage';
import type {Review} from './review';
import type {DayOfTheWeek} from './advertisement';

// Store status types (using common STATUS constants)
export const STORE_STATUS = {
  ACTIVE: 'ACTIVE',
  DELETED: 'DELETED',
  AUTO_DELETED: 'AUTO_DELETED',
} as const;

export type StoreStatus = typeof STORE_STATUS[keyof typeof STORE_STATUS];

// Store activities status types
export const ACTIVITIES_STATUS = {
  RECENT_ACTIVITY: 'RECENT_ACTIVITY',
  NO_RECENT_ACTIVITY: 'NO_RECENT_ACTIVITY'
} as const;

export type ActivitiesStatus = typeof ACTIVITIES_STATUS[keyof typeof ACTIVITIES_STATUS];

// Sales type
export const SALES_TYPE = {
  ROAD: 'ROAD',
  STORE: 'STORE',
  CONVENIENCE_STORE: 'CONVENIENCE_STORE',
  FOOD_TRUCK: 'FOOD_TRUCK'
} as const;

export type SalesType = typeof SALES_TYPE[keyof typeof SALES_TYPE];

// Open status
export const OPEN_STATUS = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
  UNKNOWN: 'UNKNOWN'
} as const;

export type OpenStatus = typeof OPEN_STATUS[keyof typeof OPEN_STATUS];

// Store type
export const STORE_TYPE = {
  USER_STORE: 'USER_STORE',
  BOSS_STORE: 'BOSS_STORE'
} as const;

export type StoreType = typeof STORE_TYPE[keyof typeof STORE_TYPE];

// Store label types
export const STORE_LABEL = {
  VERIFIED: 'VERIFIED'
} as const;

export type StoreLabel = typeof STORE_LABEL[keyof typeof STORE_LABEL];

// Search types
export const STORE_SEARCH_TYPES = {
  KEYWORD: 'keyword',
  RECENT: 'recent',
  STORE_ID: 'storeId'
} as const;

export type StoreSearchType = typeof STORE_SEARCH_TYPES[keyof typeof STORE_SEARCH_TYPES];

// Store interfaces

export const isVisitsSupported = (_storeType: StoreType): boolean => {
  return true;
};

export const isImagesSupported = (_storeType: StoreType): boolean => {
  return true;
};

export const isReportsSupported = (_storeType: StoreType): boolean => {
  return true;
};

/** StoreFoodCategoryResponse */
export interface StoreFoodCategory {
  categoryId: string;
  name: string;
  description: string;
  imageUrl: string;
  classification?: any;
  isNew: boolean;
  displayOrder?: number;
}

/**
 * StoreDataTransferItem — 항목별 이관 결과 (이번 호출에서 처리한 건수, 누적값 아님)
 * type은 서버에서 추가될 수 있어 string으로 받습니다. (REVIEW, IMAGE, VISIT, FAVORITE ...)
 * skippedCount 의미는 type마다 다릅니다.
 * - VISIT: 대상에 같은 유저·같은 날짜 방문이 있어 원본에 남은 건수
 * - FAVORITE: 대상을 이미 즐겨찾기한 유저의 원본 즐겨찾기를 삭제한 건수
 * - REVIEW, IMAGE: 항상 0
 */
export interface StoreTransferItem {
  type: string;
  transferredCount: number;
  skippedCount: number;
}

/** StoreDataTransferResponse — 이관 순서(REVIEW → IMAGE → VISIT → FAVORITE)대로 내려옵니다. */
export interface StoreTransferResult {
  contents: StoreTransferItem[];
}

/** StoreSimpleResponse — 목록/이력 응답에 포함되는 가게 요약 정보 */
export interface SimpleStore {
  storeId: number;
  storeType: StoreType;
  name: string;
  rating: number;
  address: Address;
  categories: StoreFoodCategory[];
  status: StoreStatus;
  labels: StoreLabel[];
  activitiesStatus: ActivitiesStatus;
  location?: Location;
  /** 요청 위치로부터의 거리(m). 주변 가게 조회에서만 채워지고, 그 외 API에서는 항상 null입니다. */
  distanceMeters?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

/** 전국 가게 랭킹 타입 (GET /v1/ranking/stores의 rankingType). 선택지는 enumApi의 StoreRankingType에서 조회합니다. */
export type StoreRankingType = string;

/** StoreRankingMetricKey — 오늘 버전 랭킹의 가게 활동 지표 키 */
export type StoreRankingMetricKey =
  | 'VIEW_COUNT'
  | 'UNIQUE_VIEW_COUNT'
  | 'VISIT_SUCCESS_COUNT'
  | 'VISIT_FAIL_COUNT'
  | 'FAVORITE_COUNT'
  | 'REVIEW_COUNT'
  | 'REPORT_COUNT'
  | 'IMAGE_COUNT';

/**
 * StoreOverviewResponse — 가게 목록·검색·랭킹 응답
 * recentImages/recentReviews의 store·writer는 항상 null입니다.
 */
export interface StoreOverview extends SimpleStore {
  metadata: StoreMetadata;
  /** 랭킹에 들지 않은 타입의 지표는 키가 없습니다(0으로 간주). 랭킹 대상이 아니면 빈 객체입니다. */
  activityMetrics: Partial<Record<StoreRankingMetricKey, number>>;
  /** 최신 ACTIVE 이미지 최대 3개 */
  recentImages: StoreImage[];
  /** 최신 리뷰 최대 3개 (삭제 리뷰 제외) */
  recentReviews: Review[];
}

/** SimilarStoreResponse — 유사 가게 찾기 결과 (score 내림차순) */
export interface SimilarStore {
  storeId: number;
  storeType: StoreType;
  name: string;
  address: string | null;
  distanceMeters: number;
  categories: StoreFoodCategory[];
  /** 유사도 점수 (0~100, 높을수록 같은 가게일 가능성이 높음) */
  score: number;
  /** AI 판정 근거 */
  reason: string;
}

/** StoreSalesTypeResponse */
export interface StoreSalesType {
  type: SalesType;
  description: string;
}

/** StoreOpenResponse */
export interface StoreOpen {
  status: OpenStatus;
  openStartDateTime?: string;
  isOpening: boolean;
}

/**
 * StoreAppearanceDayResponse — 요일별 출몰 정보
 * startTime/endTime은 각각 null일 수 있고(유저 제보 가게), endTime < startTime이면 익일까지 이어지는 야간 영업입니다.
 */
export interface StoreAppearanceDay {
  dayOfTheWeek: DayOfTheWeek;
  /** HH:mm. 없으면 null */
  startTime: string | null;
  /** HH:mm. 없으면 null */
  endTime: string | null;
  extra: string | null;
  locationDescription: string | null;
}

/** StoreMenuResponse */
export interface StoreMenu {
  name: string;
  description: string;
  price?: number;
  imageUrl?: string;
  count?: number;
  category?: StoreFoodCategory;
}

/** StoreMetadataResponse */
export interface StoreMetadata {
  reviewCount: number;
  subscriberCount: number;
  reportCount: number;
}

/** PreferenceResponse — 가게 설정 항목 */
export interface StorePreferenceSetting {
  code: string;
  description: string;
  value: unknown;
}

/** StorePreferenceResponse — 가게 설정 조회(GET /v1/store/{storeId}/preference) 응답 */
export interface StorePreference {
  settings: StorePreferenceSetting[];
}

/** PreferenceResponse — 가게 설정 항목 */
export interface StorePreferenceSetting {
  code: string;
  description: string;
  value: unknown;
}

/** StorePreferenceResponse — 가게 설정 조회(GET /v1/store/{storeId}/preference) 응답 */
export interface StorePreference {
  settings: StorePreferenceSetting[];
}

/**
 * StoreDetailResponse — 가게 상세 조회(GET /v1/store/{storeId}) 응답
 *
 * 목록 응답(SimpleStore)에는 없는 salesType, openStatus, menus,
 * appearanceDays, paymentMethods, metadata를 포함합니다.
 */
export interface StoreDetail {
  storeId: number;
  storeType: StoreType;
  name: string;
  rating: number;
  address: Address;
  categories: StoreFoodCategory[];
  /** 요일별 출몰 정보 (월~일 정렬). 출몰 요일이 없으면 빈 배열 */
  appearanceDays: StoreAppearanceDay[];
  paymentMethods: string[];
  menus: StoreMenu[];
  status: StoreStatus;
  activitiesStatus: ActivitiesStatus;
  labels: StoreLabel[];
  owner?: Writer;
  salesType?: StoreSalesType;
  location?: Location;
  openStatus?: StoreOpen;
  metadata?: StoreMetadata;
  createdAt?: string;
  updatedAt?: string;
}
