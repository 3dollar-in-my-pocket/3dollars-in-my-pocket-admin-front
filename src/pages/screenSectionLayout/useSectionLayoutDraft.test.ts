import {act, renderHook} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {ScreenSectionLayout, SectionTypeMeta} from '@/types/screenSectionLayout';
import useSectionLayoutDraft from './useSectionLayoutDraft';

const layout = (
  id: number,
  sectionType: ScreenSectionLayout['sectionType'],
  sectionId: string,
  displayOrder: number
): ScreenSectionLayout => ({
  id,
  screenType: 'STORE_DETAIL',
  sectionType,
  sectionId,
  displayOrder,
  marginBottom: 0,
  isVisible: true,
  createdAt: '2026-09-19T10:00:00',
  updatedAt: '2026-09-19T10:00:00',
});

/** PREVIEW > TAB > COUPON 순서의 기본 목록 */
const initialLayouts = (): ScreenSectionLayout[] => [
  layout(1, 'PREVIEW', 'PREVIEW', 100),
  layout(2, 'TAB', 'TAB', 200),
  layout(3, 'COUPON', 'COUPON', 300),
];

const renderDraft = (layouts = initialLayouts()) => {
  const hook = renderHook(() => useSectionLayoutDraft());
  act(() => hook.result.current.reset(layouts));
  return hook;
};

const sectionIds = (result: { current: ReturnType<typeof useSectionLayoutDraft> }) =>
  result.current.sections.map((section) => section.sectionId);

describe('useSectionLayoutDraft', () => {
  describe('reset', () => {
    it('displayOrder 순으로 정렬한다', () => {
      const {result} = renderDraft([
        layout(3, 'COUPON', 'COUPON', 300),
        layout(1, 'PREVIEW', 'PREVIEW', 100),
        layout(2, 'TAB', 'TAB', 200),
      ]);

      expect(sectionIds(result)).toEqual(['PREVIEW', 'TAB', 'COUPON']);
    });

    it('초기화 직후에는 변경 사항이 없다', () => {
      const {result} = renderDraft();

      expect(result.current.isDirty).toBe(false);
    });

    it('섹션마다 고유한 key를 부여한다', () => {
      const {result} = renderDraft();
      const keys = result.current.sections.map((section) => section.key);

      expect(new Set(keys).size).toBe(keys.length);
    });
  });

  describe('moveSection', () => {
    it('위로 이동한다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSection(2, 1));

      expect(sectionIds(result)).toEqual(['PREVIEW', 'COUPON', 'TAB']);
      expect(result.current.isDirty).toBe(true);
    });

    it('아래로 이동한다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSection(0, 1));

      expect(sectionIds(result)).toEqual(['TAB', 'PREVIEW', 'COUPON']);
    });

    it('범위를 벗어난 목적지는 양끝으로 보정한다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSection(0, 99));

      expect(sectionIds(result)).toEqual(['TAB', 'COUPON', 'PREVIEW']);
    });

    it('제자리 이동은 변경으로 보지 않는다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSection(1, 1));

      expect(result.current.isDirty).toBe(false);
    });
  });

  describe('moveSectionTo', () => {
    it('대상 앞에 끼워 넣는다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSectionTo(2, 0, 'before'));

      expect(sectionIds(result)).toEqual(['COUPON', 'PREVIEW', 'TAB']);
    });

    it('대상 뒤에 끼워 넣는다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSectionTo(0, 2, 'after'));

      expect(sectionIds(result)).toEqual(['TAB', 'COUPON', 'PREVIEW']);
    });

    // 뒤쪽으로 옮길 때는 원본을 들어낸 만큼 인덱스가 당겨져야 한다
    it('바로 다음 항목 뒤로 옮기면 한 칸만 내려간다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSectionTo(0, 1, 'after'));

      expect(sectionIds(result)).toEqual(['TAB', 'PREVIEW', 'COUPON']);
    });

    it('자기 자신 위치로 떨어뜨리면 순서가 유지된다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSectionTo(1, 1, 'before'));

      expect(sectionIds(result)).toEqual(['PREVIEW', 'TAB', 'COUPON']);
      expect(result.current.isDirty).toBe(false);
    });
  });

  describe('addSection', () => {
    it('목록 끝에 추가하고 sectionType을 sectionId로 쓴다', () => {
      const {result} = renderDraft();
      act(() => result.current.addSection('AD_MOB'));

      expect(sectionIds(result)).toEqual(['PREVIEW', 'TAB', 'COUPON', 'AD_MOB']);
      expect(result.current.sections[3].isVisible).toBe(true);
      expect(result.current.sections[3].marginBottom).toBe(0);
    });

    it('섹션 타입의 첫 번째 설정 타입으로 초기 설정을 채운다', () => {
      const {result} = renderDraft();
      act(() => result.current.addSection('AD_MOB'));

      expect(result.current.sections[3].config).toEqual({type: 'AD_MOB'});
    });

    it('sectionId가 겹치면 일련번호를 붙인다', () => {
      const {result} = renderDraft();
      act(() => result.current.addSection('AD_MOB'));
      act(() => result.current.addSection('AD_MOB'));

      expect(sectionIds(result)).toEqual(['PREVIEW', 'TAB', 'COUPON', 'AD_MOB', 'AD_MOB_2']);
    });
  });

  describe('removeSection / updateSection', () => {
    it('해당 인덱스를 제거한다', () => {
      const {result} = renderDraft();
      act(() => result.current.removeSection(1));

      expect(sectionIds(result)).toEqual(['PREVIEW', 'COUPON']);
    });

    it('일부 필드만 수정한다', () => {
      const {result} = renderDraft();
      act(() => result.current.updateSection(0, {marginBottom: 16}));

      expect(result.current.sections[0].marginBottom).toBe(16);
      expect(result.current.sections[0].sectionId).toBe('PREVIEW');
      expect(result.current.isDirty).toBe(true);
    });

    it('sectionId 앞뒤 공백만 바뀐 것은 변경으로 보지 않는다', () => {
      const {result} = renderDraft();
      act(() => result.current.updateSection(0, {sectionId: '  PREVIEW  '}));

      expect(result.current.isDirty).toBe(false);
    });
  });

  describe('toRequest', () => {
    it('배열 순서대로 displayOrder 없이 변환한다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSection(2, 0));

      expect(result.current.toRequest()).toEqual([
        {sectionType: 'COUPON', sectionId: 'COUPON', marginBottom: 0, isVisible: true},
        {sectionType: 'PREVIEW', sectionId: 'PREVIEW', marginBottom: 0, isVisible: true},
        {sectionType: 'TAB', sectionId: 'TAB', marginBottom: 0, isVisible: true},
      ]);
    });

    it('sectionId 앞뒤 공백을 제거한다', () => {
      const {result} = renderDraft();
      act(() => result.current.updateSection(0, {sectionId: '  PREVIEW  '}));

      expect(result.current.toRequest()[0].sectionId).toBe('PREVIEW');
    });

    it('AD_MOB 높이를 config로 변환한다', () => {
      const {result} = renderDraft();
      act(() => result.current.addSection('AD_MOB'));
      act(() => result.current.updateSection(3, {config: {type: 'AD_MOB', height: 100}}));

      expect(result.current.toRequest()[3].config).toEqual({type: 'AD_MOB', height: 100});
    });

    it('config가 없는 AD_MOB은 서버 기본값을 사용하도록 config를 생략한다', () => {
      const {result} = renderDraft([
        ...initialLayouts(),
        {...layout(4, 'AD_MOB', 'AD_MOB', 400), config: undefined},
      ]);

      expect(result.current.toRequest()[3].config).toBeUndefined();
    });

    it('노출 조건이 있으면 그대로 보내고, 없으면 생략한다', () => {
      const condition = {type: 'NOT_EXPOSED' as const, sectionIds: ['COUPON']};
      const {result} = renderDraft([
        ...initialLayouts(),
        {...layout(4, 'AD_MOB', 'AD_MOB_TOP', 400), visibilityCondition: condition},
      ]);

      expect(result.current.toRequest()[3].visibilityCondition).toEqual(condition);
      expect(result.current.toRequest()[2]).not.toHaveProperty('visibilityCondition');
    });

    it('노출 조건을 바꾸면 변경 사항으로 표시한다', () => {
      const {result} = renderDraft();
      act(() => result.current.updateSection(2, {visibilityCondition: {type: 'EXPOSED', sectionIds: ['TAB']}}));

      expect(result.current.isDirty).toBe(true);
    });
  });

  describe('고정 화면 (supportsSectionOrdering=false)', () => {
    const homeSectionTypes: SectionTypeMeta[] = ['HOME_FILTER', 'HOME_MAP_CONTROL', 'HOME_LIST', 'HOME_CURATION']
      .map((value) => ({value, label: value, isRequired: true, isConfigurable: true, allowsMultiple: false}));

    it('저장된 레이아웃이 없으면 메타 순서대로 기본 설정을 채우고 변경 사항으로 표시한다', () => {
      const {result} = renderHook(() => useSectionLayoutDraft());
      act(() => result.current.reset([], homeSectionTypes));

      expect(sectionIds(result)).toEqual(['HOME_FILTER', 'HOME_MAP_CONTROL', 'HOME_LIST', 'HOME_CURATION']);
      expect(result.current.sections[0].config).toEqual({
        type: 'HOME_FILTER',
        openStatusDefaultOn: false,
        recentActivityDefaultOn: false,
        targetStoresDefaultOn: false,
        bars: [
          'CATEGORY', 'SNS_POST', 'OPEN_STATUS', 'RECENT_ACTIVITY',
          'TARGET_STORES', 'MIN_REVIEW_RATING', 'TEST', 'SORT_TYPE',
        ],
      });
      expect(result.current.sections[2].config).toEqual({
        type: 'HOME_LIST',
        adPositions: [],
        advertisementPositions: [],
        carouselPlacements: [],
        cardAdPositions: [],
        cardAdvertisementPositions: [],
        cardAdvertisementCarouselIds: [],
      });
      expect(result.current.isDirty).toBe(true);
    });

    it('저장된 설정값을 유지하고 순서는 메타 순서, sectionId는 섹션 타입, 여백은 0으로 맞춘다', () => {
      const homeList = {
        ...layout(1, 'HOME_LIST', 'CUSTOM_ID', 100),
        marginBottom: 16,
        config: {type: 'HOME_LIST', pageSize: 20, adPositions: [3], adHeight: 80},
      };
      const {result} = renderHook(() => useSectionLayoutDraft());
      act(() => result.current.reset([homeList], homeSectionTypes));

      const section = result.current.sections[2];
      expect(section.sectionId).toBe('HOME_LIST');
      expect(section.marginBottom).toBe(0);
      expect(section.config).toEqual({
        ...homeList.config,
        cardAdPositions: [],
        cardAdvertisementPositions: [],
        cardAdvertisementCarouselIds: [],
      });
    });

    it('주변 가게 카드 광고를 바꿔도 기존 설정과 다른 섹션을 전체 저장 요청에 포함한다', () => {
      const config = {
        type: 'HOME_LIST',
        pageSize: 20,
        adPositions: [4],
        carouselPlacements: [{position: 3, carouselId: 'STORE_RANKING'}],
      };
      const list = {...layout(1, 'HOME_LIST', 'HOME_LIST', 100), config};
      const curation = {
        ...layout(2, 'HOME_CURATION', 'HOME_CURATION', 200),
        config: {type: 'HOME_CURATION', cardAdPositions: [8]},
      };
      const {result} = renderHook(() => useSectionLayoutDraft());
      act(() => result.current.reset([list, curation], homeSectionTypes));
      const before = result.current.toRequest();
      const cardAds = {
        cardAdPositions: [3],
        cardAdvertisementPositions: [1],
        cardAdvertisementCarouselIds: ['STORE_RANKING'],
      };
      act(() => result.current.updateSection(2, {config: {...config, ...cardAds}}));

      const expected = before.map((item) => item.sectionType === 'HOME_LIST'
        ? {...item, config: {...config, ...cardAds}}
        : item);
      expect(result.current.toRequest()).toEqual(expected);
    });

    it('저장 순서와 숨겨진 고정값이 달라도 편집하지 않은 홈 섹션은 변경으로 표시하지 않는다', () => {
      const layouts = homeSectionTypes.map((meta, index) => ({
        ...layout(index + 1, meta.value, `legacy-${index}`, homeSectionTypes.length - index),
        marginBottom: 16,
      }));
      const {result} = renderHook(() => useSectionLayoutDraft());
      act(() => result.current.reset(layouts, homeSectionTypes));

      expect(result.current.savedSections).toEqual(result.current.sections);
      expect(result.current.isDirty).toBe(false);

      act(() => result.current.updateSection(0, {isVisible: false}));
      expect(result.current.isDirty).toBe(true);
    });
  });

  describe('HOME_FILTER bars 전환', () => {
    const homeFilter = (config: Record<string, unknown>): ScreenSectionLayout => ({
      ...layout(1, 'HOME_FILTER', 'HOME_FILTER', 100),
      config: {type: 'HOME_FILTER', ...config} as ScreenSectionLayout['config'],
    });

    it('bars가 없는 구버전 설정은 eventFilterVisible=true면 EVENT를 포함한 기존 순서로 채운다', () => {
      const {result} = renderDraft([homeFilter({eventFilterVisible: true})]);

      expect(result.current.sections[0].config).toEqual({
        type: 'HOME_FILTER',
        bars: [
          'CATEGORY', 'EVENT', 'SNS_POST', 'OPEN_STATUS', 'RECENT_ACTIVITY',
          'TARGET_STORES', 'MIN_REVIEW_RATING', 'TEST', 'SORT_TYPE',
        ],
      });
      expect(result.current.isDirty).toBe(false);
    });

    it('bars가 없는 구버전 설정은 eventFilterVisible=false면 EVENT를 제외한다', () => {
      const {result} = renderDraft([homeFilter({eventFilterVisible: false})]);

      expect(result.current.sections[0].config?.bars).not.toContain('EVENT');
    });

    it('저장된 bars는 순서와 빈 배열을 그대로 유지한다', () => {
      const {result} = renderDraft([homeFilter({bars: []}), {
        ...homeFilter({bars: ['SORT_TYPE', 'CATEGORY']}),
        id: 2,
        sectionId: 'HOME_FILTER_2',
        displayOrder: 200,
      }]);

      expect(result.current.sections[0].config?.bars).toEqual([]);
      expect(result.current.sections[1].config?.bars).toEqual(['SORT_TYPE', 'CATEGORY']);
    });

    it('구버전 백엔드 호환을 위해 요청에 bars와 eventFilterVisible을 함께 보낸다', () => {
      const {result} = renderDraft([homeFilter({bars: ['CATEGORY', 'EVENT']})]);
      expect(result.current.toRequest()[0].config).toEqual({
        type: 'HOME_FILTER',
        bars: ['CATEGORY', 'EVENT'],
        eventFilterVisible: true,
      });

      act(() => result.current.updateSection(0, {config: {type: 'HOME_FILTER', bars: ['CATEGORY']}}));
      expect(result.current.toRequest()[0].config?.eventFilterVisible).toBe(false);
    });
  });

  describe('HOME_CURATION carouselIds', () => {
    const homeCuration = (config: Record<string, unknown>): ScreenSectionLayout => ({
      ...layout(1, 'HOME_CURATION', 'HOME_CURATION', 100),
      config: {type: 'HOME_CURATION', ...config} as ScreenSectionLayout['config'],
    });

    it('carouselIds가 없는 저장값은 서버 기본값으로 채우고 변경으로 보지 않는다', () => {
      const {result} = renderDraft([homeCuration({cardAdPositions: [3]})]);

      expect(result.current.sections[0].config).toEqual({
        type: 'HOME_CURATION',
        cardAdPositions: [3],
        cardAdvertisementPositions: [],
        cardAdvertisementCarouselIds: [],
        carouselIds: ['STORE_RANKING', 'NATIONWIDE_STORE_RANKING'],
      });
      expect(result.current.isDirty).toBe(false);
    });

    it('저장된 carouselIds는 순서를 그대로 유지해 요청에 보낸다', () => {
      const carouselIds = ['NEW_BOSS_STORES', 'STORE_RANKING'];
      const {result} = renderDraft([homeCuration({carouselIds})]);

      expect(result.current.toRequest()[0].config?.carouselIds).toEqual(carouselIds);
    });
  });

  describe('markSaved', () => {
    it('저장 응답을 새 기준선으로 삼아 변경 표시를 해제한다', () => {
      const {result} = renderDraft();
      act(() => result.current.moveSection(2, 0));
      expect(result.current.isDirty).toBe(true);

      act(() => result.current.markSaved([
        layout(3, 'COUPON', 'COUPON', 100),
        layout(1, 'PREVIEW', 'PREVIEW', 200),
        layout(2, 'TAB', 'TAB', 300),
      ]));

      expect(result.current.isDirty).toBe(false);
      expect(sectionIds(result)).toEqual(['COUPON', 'PREVIEW', 'TAB']);
    });
  });
});
