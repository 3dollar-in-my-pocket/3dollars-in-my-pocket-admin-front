import {describe, expect, it} from 'vitest';
import {SectionLayoutDraft} from './useSectionLayoutDraft';
import {diffSectionLayouts} from './sectionLayoutDiff';

const draft = (
  sectionType: SectionLayoutDraft['sectionType'],
  sectionId: string,
  overrides: Partial<SectionLayoutDraft> = {}
): SectionLayoutDraft => ({
  key: `key-${sectionId}`,
  sectionType,
  sectionId,
  marginBottom: 0,
  isVisible: true,
  visibilityCondition: null,
  ...overrides,
});

/** PREVIEW > TAB > COUPON 순서의 저장된 상태 */
const saved = (): SectionLayoutDraft[] => [
  draft('PREVIEW', 'PREVIEW', {marginBottom: 8}),
  draft('TAB', 'TAB'),
  draft('COUPON', 'COUPON', {marginBottom: 16}),
];

const findEntry = (entries: ReturnType<typeof diffSectionLayouts>['entries'], sectionId: string) =>
  entries.find((entry) => entry.sectionId === sectionId);

describe('diffSectionLayouts', () => {
  it('변경이 없으면 hasChanges가 false다', () => {
    const diff = diffSectionLayouts(saved(), saved());

    expect(diff.hasChanges).toBe(false);
    expect(diff.entries.every((entry) => entry.status === 'unchanged')).toBe(true);
  });

  it('추가된 섹션을 added로 표시한다', () => {
    const diff = diffSectionLayouts(saved(), [...saved(), draft('REVIEW', 'REVIEW')]);

    expect(diff.addedCount).toBe(1);
    const entry = findEntry(diff.entries, 'REVIEW');
    expect(entry?.status).toBe('added');
    expect(entry?.beforeOrder).toBeNull();
    expect(entry?.afterOrder).toBe(4);
  });

  it('고정 화면에 섹션을 추가해도 뒤쪽 섹션을 이동으로 표시하지 않는다', () => {
    const before = saved();
    const after = [draft('REVIEW', 'REVIEW'), ...before];
    const diff = diffSectionLayouts(before, after, {}, false);

    expect(diff.addedCount).toBe(1);
    expect(diff.movedCount).toBe(0);
    expect(diff.entries.slice(1).every((entry) => entry.status === 'unchanged')).toBe(true);
  });

  it('빠진 섹션을 removed로 표시한다', () => {
    const diff = diffSectionLayouts(saved(), saved().slice(0, 2));

    expect(diff.removedCount).toBe(1);
    const entry = findEntry(diff.entries, 'COUPON');
    expect(entry?.status).toBe('removed');
    expect(entry?.beforeOrder).toBe(3);
    expect(entry?.afterOrder).toBeNull();
  });

  it('순서만 바뀌면 moved로 표시하고 전/후 순서를 담는다', () => {
    const after = saved();
    const [coupon] = after.splice(2, 1);
    after.unshift(coupon);

    const diff = diffSectionLayouts(saved(), after);

    expect(diff.movedCount).toBe(3);
    const entry = findEntry(diff.entries, 'COUPON');
    expect(entry?.status).toBe('moved');
    expect(entry?.beforeOrder).toBe(3);
    expect(entry?.afterOrder).toBe(1);
  });

  describe('값 변경', () => {
    it('하단 여백 변경을 updated로 표시한다', () => {
      const after = saved();
      after[0] = {...after[0], marginBottom: 24};

      const diff = diffSectionLayouts(saved(), after);
      const entry = findEntry(diff.entries, 'PREVIEW');

      expect(diff.updatedCount).toBe(1);
      expect(entry?.status).toBe('updated');
      expect(entry?.changes).toEqual([{label: '하단 여백', before: '8', after: '24'}]);
    });

    it('노출 여부 변경을 한국어로 표시한다', () => {
      const after = saved();
      after[2] = {...after[2], isVisible: false};

      const diff = diffSectionLayouts(saved(), after);
      const entry = findEntry(diff.entries, 'COUPON');

      expect(entry?.changes).toEqual([{label: '노출 여부', before: '노출', after: '미노출'}]);
    });

    it('노출 조건 변경을 요약해 표시한다', () => {
      const after = saved();
      after[2] = {...after[2], visibilityCondition: {type: 'NOT_EXPOSED', sectionIds: ['AD_1', 'AD_2']}};

      const diff = diffSectionLayouts(saved(), after);
      const entry = findEntry(diff.entries, 'COUPON');

      expect(entry?.changes).toEqual([{label: '노출 조건', before: '조건 없음', after: 'AD_1, AD_2 모두 미노출 시'}]);
    });

    it('여러 필드가 바뀌면 모두 담는다', () => {
      const after = saved();
      after[0] = {...after[0], marginBottom: 0, isVisible: false};

      const diff = diffSectionLayouts(saved(), after);
      const entry = findEntry(diff.entries, 'PREVIEW');

      expect(entry?.changes).toHaveLength(2);
    });
  });

  // 서버가 sectionId로 레코드를 매칭하므로 ID 변경은 삭제 + 재생성이다
  it('sectionId를 바꾸면 삭제와 추가로 표시한다', () => {
    const after = saved();
    after[2] = {...after[2], sectionId: 'COUPON_NEW'};

    const diff = diffSectionLayouts(saved(), after);

    expect(findEntry(diff.entries, 'COUPON')?.status).toBe('removed');
    expect(findEntry(diff.entries, 'COUPON_NEW')?.status).toBe('added');
    expect(diff.removedCount).toBe(1);
    expect(diff.addedCount).toBe(1);
  });

  it('sectionId 앞뒤 공백은 같은 섹션으로 본다', () => {
    const after = saved();
    after[0] = {...after[0], sectionId: '  PREVIEW  '};

    const diff = diffSectionLayouts(saved(), after);

    expect(diff.hasChanges).toBe(false);
  });

  it('삭제 항목을 목록 뒤로 모은다', () => {
    const after = [draft('TAB', 'TAB'), draft('PREVIEW', 'PREVIEW', {marginBottom: 8})];
    const diff = diffSectionLayouts(saved(), after);

    expect(diff.entries[diff.entries.length - 1].sectionId).toBe('COUPON');
  });

  it('저장된 상태가 비어 있으면 모두 추가로 본다', () => {
    const diff = diffSectionLayouts([], saved());

    expect(diff.addedCount).toBe(3);
    expect(diff.removedCount).toBe(0);
    expect(diff.hasChanges).toBe(true);
  });

  it('ENUM 설정 값은 표시명과 함께 보여준다', () => {
    const before = [draft('HOME_BOTTOM_SHEET_TAB', 'HOME_BOTTOM_SHEET_TAB', {
      config: {type: 'HOME_BOTTOM_SHEET_TAB', defaultSelectedTab: 'DEFAULT'},
    })];
    const after = [draft('HOME_BOTTOM_SHEET_TAB', 'HOME_BOTTOM_SHEET_TAB', {
      config: {type: 'HOME_BOTTOM_SHEET_TAB', defaultSelectedTab: 'CURATION'},
    })];

    const diff = diffSectionLayouts(before, after, {HomeBottomSheetTab: {DEFAULT: '기본'}});
    const change = findEntry(diff.entries, 'HOME_BOTTOM_SHEET_TAB')?.changes[0];

    expect(change?.before).toBe('홈 바텀시트 탭 설정 (기본 선택 탭=기본 (DEFAULT))');
    // 표시명을 모르는 값은 원래 값을 그대로 보여준다
    expect(change?.after).toBe('홈 바텀시트 탭 설정 (기본 선택 탭=CURATION)');
  });

  it('캐러셀 배치는 위치 순으로 표시명과 함께 보여주고, 순서만 바뀐 경우는 변경으로 보지 않는다', () => {
    const placements = [
      {position: 8, carouselId: 'NATIONWIDE_STORE_RANKING'},
      {position: 3, carouselId: 'STORE_RANKING'},
    ];
    const before = [draft('HOME_LIST', 'HOME_LIST', {
      config: {type: 'HOME_LIST', carouselPlacements: placements},
    })];
    const reordered = [draft('HOME_LIST', 'HOME_LIST', {
      config: {type: 'HOME_LIST', carouselPlacements: [...placements].reverse()},
    })];
    const after = [draft('HOME_LIST', 'HOME_LIST', {
      config: {type: 'HOME_LIST', carouselPlacements: []},
    })];
    const labels = {HomeCurationCarouselType: {STORE_RANKING: '주변 인기 TOP 10'}};

    expect(diffSectionLayouts(before, reordered, labels).hasChanges).toBe(false);
    const change = findEntry(diffSectionLayouts(before, after, labels).entries, 'HOME_LIST')?.changes[0];
    expect(change?.before).toBe(
      '홈 목록 설정 (목록 캐러셀 배치 위치=[3: 주변 인기 TOP 10 (STORE_RANKING), 8: NATIONWIDE_STORE_RANKING])'
    );
    expect(change?.after).toBe('홈 목록 설정 (목록 캐러셀 배치 위치=[])');
  });
});
