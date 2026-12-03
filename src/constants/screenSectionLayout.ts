import {
  ScreenType,
  ScreenTypeMeta,
  SectionConfigFieldMeta,
  SectionConfigMeta,
  SectionType,
  SectionTypeMeta,
  SectionVisibilityCondition,
  SectionVisibilityConditionType
} from '@/types/screenSectionLayout';

export interface ScreenApplicationOption {
  value: string;
  label: string;
  /** false면 탭은 보이지만 선택할 수 없습니다. */
  enabled: boolean;
}

export const SCREEN_APPLICATIONS: ScreenApplicationOption[] = [
  {value: 'USER', label: '유저앱', enabled: true},
  {value: 'BOSS', label: '사장님앱', enabled: true},
];

export const DEFAULT_SCREEN_APPLICATION = 'USER';

/** 메타데이터 조회 전 초기 상태에서 사용하는 화면 코드입니다. 탭 목록에서도 맨 앞에 둡니다. */
export const DEFAULT_SCREEN_TYPE: ScreenType = 'HOME';

/**
 * 미리보기를 보여주지 않는 화면. 세로 블록 미리보기가 실제 화면과 맞지 않습니다.
 * HOME은 지도·바텀시트 구조이고, BOTTOM_NAVIGATION은 탭 노출 설정만 관리합니다.
 */
export const SCREENS_WITHOUT_PREVIEW: ScreenType[] = ['HOME', 'BOTTOM_NAVIGATION'];

/** 화면 탭 순서. 기본 화면(HOME)을 맨 앞에 두고 나머지는 서버 응답 순서를 유지합니다. */
export const orderScreenTypes = (screens: ScreenTypeMeta[]): ScreenTypeMeta[] => [
  ...screens.filter((screen) => screen.value === DEFAULT_SCREEN_TYPE),
  ...screens.filter((screen) => screen.value !== DEFAULT_SCREEN_TYPE),
];

/** 서버에서 조회한 화면 메타데이터에서 화면을 찾습니다. */
export const findScreenTypeMeta = (
  screens: ScreenTypeMeta[],
  screenType: ScreenType
): ScreenTypeMeta | undefined => screens.find((screen) => screen.value === screenType);

/** 서버에서 조회한 섹션 메타데이터에서 섹션을 찾습니다. */
export const findSectionTypeMeta = (
  sectionTypes: SectionTypeMeta[],
  sectionType: SectionType
): SectionTypeMeta | undefined => sectionTypes.find((section) => section.value === sectionType);

export const getSectionTypeLabel = (
  sectionTypes: SectionTypeMeta[],
  sectionType: SectionType
): string => findSectionTypeMeta(sectionTypes, sectionType)?.label ?? sectionType;

/** 노출 조건 종류별 표시명. 예: "AD_1 노출 시" */
export const VISIBILITY_CONDITION_TYPE_LABELS: Record<SectionVisibilityConditionType, string> = {
  EXPOSED: '노출 시',
  NOT_EXPOSED: '미노출 시',
};

/** 전/후 비교에 표시할 노출 조건 요약. 예: "AD_1, AD_2 중 하나라도 노출 시" */
export const formatVisibilityCondition = (condition?: SectionVisibilityCondition | null): string => {
  if (!condition) return '조건 없음';
  const ids = condition.sectionIds.length > 0 ? condition.sectionIds.join(', ') : '(기준 섹션 없음)';
  if (condition.type === 'EXPOSED') {
    return condition.sectionIds.length > 1 ? `${ids} 중 하나라도 노출 시` : `${ids} 노출 시`;
  }
  return condition.sectionIds.length > 1 ? `${ids} 모두 미노출 시` : `${ids} 미노출 시`;
};

export const getConfigurableSectionTypes = (sectionTypes: SectionTypeMeta[]): SectionTypeMeta[] =>
  sectionTypes.filter((section) => section.isConfigurable);

type FieldOptions = Pick<SectionConfigFieldMeta, 'unit' | 'presets' | 'description' | 'defaultValue'>;

const integerField = (
  name: string,
  label: string,
  min: number,
  max?: number,
  options: FieldOptions = {}
): SectionConfigFieldMeta => ({
  name,
  label,
  valueType: 'INTEGER',
  isRequired: true,
  min,
  max,
  ...options,
});

const booleanField = (name: string, label: string): SectionConfigFieldMeta => ({
  name,
  label,
  valueType: 'BOOLEAN',
  isRequired: false,
});

const positionsField = (name: string): SectionConfigFieldMeta => ({
  name,
  label: '배치 위치',
  valueType: 'INTEGER_LIST',
  isRequired: false,
  min: 1,
  maxItems: 20,
  description: '비워 두면 표시되지 않습니다.',
});

const stringListField = (
  name: string,
  label: string,
  enumName: string,
  maxItems: number,
  description?: string
): SectionConfigFieldMeta => ({
  name,
  label,
  valueType: 'STRING_LIST',
  isRequired: false,
  enumName,
  maxItems,
  description,
});

const positiveDecimalField = (name: string, label: string, options: FieldOptions = {}): SectionConfigFieldMeta => ({
  name,
  label,
  valueType: 'DECIMAL',
  isRequired: true,
  min: 0,
  isMinExclusive: true,
  ...options,
});

const enumField = (name: string, label: string, enumName: string): SectionConfigFieldMeta => ({
  name,
  label,
  valueType: 'ENUM',
  isRequired: true,
  enumName,
});

/** 서버 enum 값 중에서 골라 순서대로 나열하는 필드. minItems가 없으면 빈 배열도 유효한 값입니다. */
const orderedEnumListField = (
  name: string,
  label: string,
  enumName: string,
  defaultValue: string[],
  options: Pick<SectionConfigFieldMeta, 'minItems' | 'maxItems' | 'description'> = {}
): SectionConfigFieldMeta => ({
  name,
  label,
  valueType: 'ORDERED_STRING_LIST',
  isRequired: true,
  enumName,
  defaultValue,
  ...options,
});

/**
 * 홈 필터 바(HomeFilterBarType) 전체의 기존 고정 노출 순서.
 * 선택지와 표시명은 서버 enum에서 조회하고, 이 값은 기본 구성과 구버전 설정 변환에만 사용합니다.
 */
export const HOME_FILTER_BAR_ORDER = [
  'CATEGORY',
  'EVENT',
  'SNS_POST',
  'OPEN_STATUS',
  'RECENT_ACTIVITY',
  'TARGET_STORES',
  'MIN_REVIEW_RATING',
  'TEST',
  'SORT_TYPE',
];

/** 새 HOME_FILTER 설정의 기본 바 구성. 서버와 같이 EVENT를 제외한 전체 바를 기존 순서로 둡니다. */
export const HOME_FILTER_DEFAULT_BARS = HOME_FILTER_BAR_ORDER.filter((bar) => bar !== 'EVENT');

/** 요즘 뜨는 탭 캐러셀 기본 구성. 서버가 carouselIds 생략 시 적용하는 기본값과 같습니다. */
export const HOME_CURATION_DEFAULT_CAROUSEL_IDS = ['STORE_RANKING', 'NATIONWIDE_STORE_RANKING'];

/** 광고 높이 필드. 애드몹/리스트/큐레이션 광고 모두 같은 범위와 추천값을 사용합니다. */
const adHeightField = (name: string, label: string): SectionConfigFieldMeta =>
  integerField(name, label, 50, 200, {unit: 'dp', presets: [50, 100, 150, 200]});

/**
 * 같은 그룹으로 묶어 표시할 필드 목록.
 * 그룹 안에서는 label만 보여주므로 label에 그룹 이름을 반복하지 않습니다. (전체 이름: getConfigFieldFullLabel)
 */
const inGroup = (group: string, fields: SectionConfigFieldMeta[]): SectionConfigFieldMeta[] =>
  fields.map((field) => ({...field, group}));

const carouselCardAdFields: SectionConfigFieldMeta[] = [
  ...inGroup('카드 애드몹', [
    {...positionsField('cardAdPositions'), label: '애드몹 배치 위치', defaultValue: []},
  ]),
  ...inGroup('카드 자체 광고', [
    {...positionsField('cardAdvertisementPositions'), label: '자체 광고 배치 위치', defaultValue: []},
    {
      ...stringListField(
        'cardAdvertisementCarouselIds',
        '자체 광고 적용 캐러셀',
        'HomeCurationCarouselType',
        10,
        '선택한 캐러셀에만 자체 광고가 표시됩니다.'
      ),
      defaultValue: [],
    },
  ]),
];

const CAROUSEL_CARD_AD_GUIDE =
  '카드 광고는 광고 삽입 전 캐러셀 안의 가게 카드 순번을 1부터 셉니다. '
  + '같은 위치에 자체 광고가 채워지면 애드몹보다 우선합니다. 처음 불러올 때와 카테고리를 바꿀 때 모두 적용됩니다.';

/** 그룹 밖(오류 메시지, 변경 비교 요약)에서 쓰는 필드 이름. 예: "카드 애드몹 배치 위치" */
export const getConfigFieldFullLabel = (field: SectionConfigFieldMeta): string =>
  [field.parentGroup, field.group, field.label].filter(Boolean).join(' ');

const EMPTY_CONFIG: SectionConfigMeta = {type: 'EMPTY', label: '추가 설정 없음', fields: []};

/**
 * 섹션 타입별로 선택할 수 있는 설정 타입과 입력 필드 정의.
 *
 * 서버의 섹션 설정 정의와 맞춰 관리합니다. 여기에 없는 섹션 타입은 EMPTY 설정만 사용합니다.
 */
export const SECTION_CONFIGS: Record<SectionType, SectionConfigMeta[]> = {
  AD_MOB: [
    {
      type: 'AD_MOB',
      label: '광고 설정',
      fields: [adHeightField('height', '광고 영역 높이')],
    },
  ],
  HOME_FILTER: [
    {
      type: 'HOME_FILTER',
      label: '홈 필터 설정',
      fields: [
        booleanField('openStatusDefaultOn', '"영업중" 필터 기본 켜기'),
        booleanField('recentActivityDefaultOn', '"최근 활동" 필터 기본 켜기'),
        booleanField('targetStoresDefaultOn', '"사장님 직영점만" 필터 기본 켜기'),
        orderedEnumListField(
          'bars',
          '노출 필터 바',
          'HomeFilterBarType',
          HOME_FILTER_DEFAULT_BARS
        ),
      ],
    },
  ],
  HOME_MAP_CONTROL: [
    {
      type: 'HOME_MAP_CONTROL',
      label: '홈 지도 설정',
      fields: [positiveDecimalField('initialMapZoomLevel', '지도 시작 확대 수준')],
    },
  ],
  HOME_LIST: [
    {
      type: 'HOME_LIST',
      label: '홈 목록 설정',
      guide: {
        title: '배치 위치 안내',
        paragraphs: [
          '광고와 캐러셀(큐레이션)을 넣기 전의 가게 순번을 1부터 셉니다. 3을 입력하면 세 번째 가게 앞에 표시됩니다.',
          '광고는 가게 수까지, 캐러셀은 가게 수 + 1까지 표시됩니다. 그보다 큰 위치에는 표시되지 않습니다.',
          '같은 위치에서는 광고 → 캐러셀 → 가게 순으로 표시됩니다. 자체 광고와 애드몹이 겹치면 자체 광고가 우선합니다.',
          '캐러셀 내부에 광고를 표시하려면 먼저 목록 캐러셀에 해당 캐러셀을 추가하세요.',
          CAROUSEL_CARD_AD_GUIDE,
        ],
        examples: [
          {
            label: '가게 3곳일 때 광고, 3번으로 설정시',
            items: ['가게 1', '가게 2', '광고', '캐러셀', '가게 3'],
          },
          {
            label: '가게 3곳일 때 광고, 4번으로 설정시',
            items: ['가게 1', '가게 2', '가게 3', '캐러셀'],
            note: '광고는 배치 위치(4번)가 가게 수(3곳)보다 커서 표시되지 않습니다.',
          },
          {
            label: '카드 자체 광고 1번, 카드 애드몹 3번',
            items: ['자체 광고', '가게 1', '가게 2', '애드몹', '가게 3'],
            containerLabel: '자체 광고 대상으로 선택한 랭킹 캐러셀',
          },
        ],
      },
      fields: [
        integerField('pageSize', '한 번에 불러올 가게 수', 1, undefined, {unit: '개'}),
        ...inGroup('목록 애드몹', [
          positionsField('adPositions'),
          adHeightField('adHeight', '영역 높이'),
        ]),
        ...inGroup('목록 자체 광고', [
          positionsField('advertisementPositions'),
        ]),
        ...inGroup('목록 캐러셀', [
          {
            name: 'carouselPlacements',
            label: '배치 위치',
            valueType: 'CAROUSEL_PLACEMENT_LIST',
            isRequired: false,
            min: 1,
            enumName: 'HomeCurationCarouselType',
          },
        ]),
        ...carouselCardAdFields.map((field) => ({
          ...field,
          parentGroup: '목록 캐러셀',
          group: '캐러셀 카드',
        })),
      ],
    },
  ],
  HOME_CURATION: [
    {
      type: 'HOME_CURATION',
      label: '홈 큐레이션 설정',
      guide: {
        title: '배치 위치 안내',
        paragraphs: [
          '캐러셀 애드몹은 실제로 표시할 캐러셀을 확정한 뒤, 그 목록에서 지정한 위치에 표시됩니다.',
          CAROUSEL_CARD_AD_GUIDE,
        ],
        examples: [
          {label: '캐러셀 애드몹 2번', items: ['캐러셀 1', '애드몹', '캐러셀 2'], vertical: true},
          {label: '카드 애드몹 2번', items: ['카드 1', '애드몹', '카드 2'], containerLabel: '캐러셀 1'},
          {
            label: '카드 자체 광고 2번',
            items: ['카드 1', '자체 광고', '카드 2'],
            containerLabel: '적용 대상으로 선택한 캐러셀',
          },
        ],
      },
      fields: [
        orderedEnumListField(
          'carouselIds',
          '노출 캐러셀',
          'HomeCurationCarouselType',
          HOME_CURATION_DEFAULT_CAROUSEL_IDS,
          {
            minItems: 1,
            maxItems: 10,
            description: '선택한 순서대로 표시됩니다. 앱 버전이 지원하지 않거나 조회 결과가 없는 캐러셀은 '
              + '표시되지 않을 수 있습니다.',
          }
        ),
        ...inGroup('캐러셀 애드몹', [
          positionsField('carouselAdPositions'),
          adHeightField('carouselAdHeight', '영역 높이'),
        ]),
        ...carouselCardAdFields,
      ],
    },
  ],
  HOME_NEWS: [
    {
      type: 'HOME_NEWS',
      label: '홈 소식 설정',
      guide: {
        title: '배치 위치 안내',
        paragraphs: [
          '첫 페이지의 소식 카드 순번을 기준으로 애드몹을 배치합니다. 실제로 생성된 소식 카드가 3개라면 1번부터 3번까지만 적용됩니다.',
        ],
        examples: [
          {label: '소식 애드몹 2번', items: ['소식 1', '애드몹', '소식 2', '소식 3']},
        ],
      },
      fields: [
        integerField('pageSize', '한 번에 불러올 소식 카드 수', 1, 30, {unit: '개', defaultValue: 20}),
        ...inGroup('소식 애드몹', [
          {
            ...positionsField('adPositions'),
            defaultValue: [4],
          },
          integerField('adHeight', '영역 높이', 1, 200, {unit: 'pt', presets: [50, 100, 150, 200], defaultValue: 50}),
        ]),
      ],
    },
  ],
  BOTTOM_NAVIGATION_TABS: [
    {
      type: 'BOTTOM_NAVIGATION_TABS',
      label: '하단 탭 설정',
      fields: [
        {
          ...booleanField('eventTabEnabled', '이벤트 탭 노출'),
          description: '가게 제보와 커뮤니티 사이에 이벤트 탭을 표시합니다. 저장된 설정이 없으면 '
            + 'USER_APP_BOTTOM_NAVIGATION_EVENT_TAB_ENABLE 정책값이 적용됩니다.',
        },
      ],
    },
  ],
  BOSS_BOTTOM_NAVIGATION_TABS: [
    {
      type: 'BOSS_BOTTOM_NAVIGATION_TABS',
      label: '하단 탭 설정',
      fields: [
        {
          ...booleanField('aiRecommendTabsEnabled', 'AI 추천 탭 노출'),
          description: '사장님 개인 AI 추천 설정도 켜져 있어야 표시됩니다. 저장된 설정이 없으면 '
            + 'BOSS_APP_AI_RECOMMEND_TABS_ENABLE 정책값이 적용됩니다.',
        },
      ],
    },
  ],
  HOME_BOTTOM_SHEET_TAB: [
    {
      type: 'HOME_BOTTOM_SHEET_TAB',
      label: '홈 바텀시트 탭 설정',
      fields: [enumField('defaultSelectedTab', '기본 선택 탭', 'HomeBottomSheetTab')],
    },
  ],
};

/** 설정 필드가 선택지로 쓰는 서버 enum 이름 목록 */
export const SECTION_CONFIG_ENUM_NAMES: string[] = Array.from(new Set(
  Object.values(SECTION_CONFIGS).flat()
    .flatMap((config) => config.fields)
    .map((field) => field.enumName)
    .filter((enumName): enumName is string => Boolean(enumName))
));

/** 설정 타입으로 설정 정의를 찾습니다. 설정 타입은 섹션 타입 간에 겹치지 않습니다. */
export const findConfigMetaByType = (configType: string): SectionConfigMeta | undefined =>
  [EMPTY_CONFIG, ...Object.values(SECTION_CONFIGS).flat()].find((config) => config.type === configType);

/** 섹션 타입이 지원하는 설정 목록. 첫 번째 항목이 섹션 추가 시 기본 설정 타입입니다. */
export const getSectionConfigs = (sectionType: SectionType): SectionConfigMeta[] =>
  SECTION_CONFIGS[sectionType] ?? [EMPTY_CONFIG];
