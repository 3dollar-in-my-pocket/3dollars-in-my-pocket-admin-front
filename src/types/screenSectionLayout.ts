/**
 * 화면 섹션 레이아웃 타입 정의
 *
 * 유저 앱 화면(가게 상세 등)의 섹션 노출 순서/하단 여백/노출 여부를 관리합니다.
 */

/** 레이아웃을 설정할 유저 앱 화면 */
export type ScreenType = string;

/** 섹션 타입 (STORE_DETAIL 기준) */
export type SectionType = string;

/** 화면 메타 정보 */
export interface ScreenTypeMeta {
  value: ScreenType;
  label: string;
  /** 섹션 추가·삭제·순서 변경 지원 여부. false면 섹션 구성이 고정되고 섹션별 설정값만 편집합니다. */
  supportsSectionOrdering: boolean;
}

/**
 * 설정 값 타입.
 * - ORDERED_STRING_LIST: 선택지(enumName 또는 options) 중에서 고른 문자열 목록. 배열 순서가 의미를 가지며(예: 노출 순서),
 *   minItems가 없으면 빈 배열도 유효합니다.
 * - CAROUSEL_PLACEMENT_LIST: 목록 위치(position)와 enumName 선택지(carouselId)의 쌍 목록. 위치와 ID 모두 중복할 수 없습니다.
 */
export type ConfigValueType =
  'INTEGER' | 'DECIMAL' | 'BOOLEAN' | 'INTEGER_LIST' | 'STRING_LIST' | 'ORDERED_STRING_LIST' | 'ENUM'
  | 'CAROUSEL_PLACEMENT_LIST';

/** 서버가 선택지를 내려주지 않는 필드(STRING_LIST/ORDERED_STRING_LIST)에서 어드민이 직접 정의하는 선택지 */
export interface SectionConfigOption {
  value: string;
  label: string;
}

/** 설정 입력 필드 정의 */
export interface SectionConfigFieldMeta {
  /** 서버 요청에 쓰는 키 */
  name: string;
  /** 화면과 오류 메시지에 보여줄 이름 */
  label: string;
  valueType: ConfigValueType;
  isRequired: boolean;
  /** 최솟값. INTEGER_LIST는 각 원소의 최솟값 */
  min?: number;
  /** 최댓값(포함). INTEGER_LIST는 각 원소의 최댓값 */
  max?: number;
  /** 목록 값의 최소 원소 개수. 현재 ORDERED_STRING_LIST에서만 사용합니다. */
  minItems?: number;
  /** 목록 값의 최대 원소 개수 */
  maxItems?: number;
  /** true면 min을 포함하지 않습니다(초과). */
  isMinExclusive?: boolean;
  /** 입력값 뒤에 붙일 단위. 예: dp, m */
  unit?: string;
  /** 빠르게 고를 수 있는 추천값. INTEGER/DECIMAL에서만 사용합니다. */
  presets?: number[];
  /** ENUM/STRING_LIST/ORDERED_STRING_LIST 선택지를 조회할 서버 enum 이름 (enumApi 응답의 키). */
  enumName?: string;
  /** 입력 폼에서 묶어 보여줄 그룹 이름. 예: 애드몹, 자체 광고. 없으면 그룹 없이 표시합니다. */
  group?: string;
  /** group을 감싸는 상위 설정 묶음 이름. */
  parentGroup?: string;
  /** STRING_LIST/ORDERED_STRING_LIST 선택지 */
  options?: SectionConfigOption[];
  /** 설정 타입을 새로 고를 때의 초기값. 없으면 값 타입별 기본값(buildDefaultConfig)을 사용합니다. */
  defaultValue?: SectionConfigValue;
  description?: string;
}

/** 섹션이 지원하는 설정 타입과 입력 필드 스키마. 저장된 설정값이 아닙니다. (constants/screenSectionLayout.ts) */
export interface SectionConfigMeta {
  type: string;
  /** 설정 타입 선택 시 보여줄 이름 */
  label: string;
  fields: SectionConfigFieldMeta[];
  guide?: {
    title: string;
    paragraphs: string[];
    examples?: {
      label: string;
      items: string[];
      note?: string;
      vertical?: boolean;
      containerLabel?: string;
    }[];
  };
}

/** 섹션 메타 정보 */
export interface SectionTypeMeta {
  value: SectionType;
  label: string;
  /** 교체 요청에 반드시 isVisible=true로 포함되어야 하는 섹션 */
  isRequired: boolean;
  /** 어드민에서 교체 요청에 포함할 수 있는 섹션 */
  isConfigurable: boolean;
  /** 동일 섹션을 여러 번 넣을 수 있는지 여부 */
  allowsMultiple: boolean;
  /** 노출 조건(visibilityCondition)을 지정할 수 있는 섹션. 이 값이 true일 때만 조건 입력 UI를 보여줍니다. */
  supportsVisibilityCondition?: boolean;
}

/**
 * 노출 조건 종류. 기준 섹션이 실제로 화면에 내려갔는지를 기준으로 합니다.
 * (데이터가 없어 빠진 섹션, isVisible=false인 섹션은 노출되지 않은 것으로 봅니다.)
 *
 * - EXPOSED: sectionIds 중 하나라도 노출될 때 이 섹션을 노출
 * - NOT_EXPOSED: sectionIds가 모두 노출되지 않을 때 이 섹션을 노출
 */
export type SectionVisibilityConditionType = 'EXPOSED' | 'NOT_EXPOSED';

/** 다른 섹션의 노출 여부에 따른 노출 조건. null이면 조건 없음(항상 노출)입니다. */
export interface SectionVisibilityCondition {
  type: SectionVisibilityConditionType;
  /** 기준 섹션의 sectionId */
  sectionIds: string[];
}

/**
 * 홈 목록 사이에 넣을 캐러셀 하나. position은 광고와 캐러셀을 넣기 전의 가게 순번(1부터)입니다.
 * 입력 도중에는 position이 undefined/NaN, carouselId가 빈 문자열일 수 있으며 저장 전 검증에서 걸러집니다.
 */
export interface CarouselPlacement {
  position?: number;
  carouselId: string;
}

/** 설정 필드 값. 입력 도중에는 숫자 자리에 NaN이 들어갈 수 있으며, 저장 전 검증에서 걸러집니다. */
export type SectionConfigValue = number | boolean | number[] | string[] | string | CarouselPlacement[];

/**
 * 섹션 설정값.
 *
 * type은 섹션 타입별 설정 정의(SECTION_CONFIGS)의 type 중 하나이고, 나머지 키는 해당 fields의 name입니다.
 * 예: {type: 'AD_MOB', height: 100},
 *     {type: 'HOME_LIST', pageSize: 20, adPositions: [3, 8], adHeight: 80, carouselPlacements: [{position: 3, carouselId: 'STORE_RANKING'}]}
 */
export interface ScreenSectionLayoutConfig {
  type: string;
  [field: string]: SectionConfigValue | undefined;
}

/** 섹션 레이아웃 (서버 응답) */
export interface ScreenSectionLayout {
  id: number;
  screenType: ScreenType;
  sectionType: SectionType;
  sectionId: string;
  /** 노출 순서. 서버가 배열 순서로 계산해 내려줍니다. */
  displayOrder: number;
  marginBottom: number;
  isVisible: boolean;
  config?: ScreenSectionLayoutConfig | null;
  visibilityCondition?: SectionVisibilityCondition | null;
  createdAt: string;
  updatedAt: string;
}

/** 교체 요청의 섹션 항목. displayOrder는 배열 순서로 결정되므로 보내지 않습니다. */
export interface ScreenSectionLayoutItemRequest {
  sectionType: SectionType;
  sectionId: string;
  marginBottom: number;
  isVisible: boolean;
  /** 생략하면 서버 기본값을 사용합니다. */
  config?: ScreenSectionLayoutConfig;
  /** 생략하면 조건 없음(항상 노출)입니다. */
  visibilityCondition?: SectionVisibilityCondition;
}

/** 섹션 레이아웃 전체 교체 요청 */
export interface ReplaceScreenSectionLayoutsRequest {
  /** 섹션 목록. 배열 순서가 곧 노출 순서입니다. */
  sections: ScreenSectionLayoutItemRequest[];
}

/** 섹션 레이아웃 목록 응답 */
export interface ScreenSectionLayoutListResponse {
  contents: ScreenSectionLayout[];
}

/** marginBottom 허용 범위 */
export const MARGIN_BOTTOM_MIN = 0;
export const MARGIN_BOTTOM_MAX = 100;

/** sectionId 최대 길이 */
export const SECTION_ID_MAX_LENGTH = 100;
