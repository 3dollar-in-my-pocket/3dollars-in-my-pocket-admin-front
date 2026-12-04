import {validateStoreSearch} from '@/utils/validation/storeValidation';
import storeApi from '@/api/storeApi';
import rankingApi from '@/api/rankingApi';
import {
  SimpleStore,
  STORE_SEARCH_TYPES,
  StoreOverview,
  StoreRankingType,
  StoreSearchType,
  StoreType
} from '@/types/store';

const PAGE_SIZE = 20;

interface SearchParams {
  /** useSearch는 string으로 넘기므로 여기서 좁힙니다. */
  searchType: string;
  searchQuery: string;
  cursor: string | null;
  targetStores?: StoreType[];
  /** 지정하면 키워드·가게 종류 조건 없이 전국 랭킹 순으로 조회합니다. */
  rankingType?: StoreRankingType | null;
}

interface SearchResult {
  ok: boolean;
  data: {
    /** ID 검색은 상세 응답이라 목록 전용 필드(activityMetrics 등)가 없습니다. */
    results: (StoreOverview | SimpleStore)[];
    hasMore: boolean;
    nextCursor: string | null;
    replace?: boolean;
  };
}

/**
 * 전국 랭킹 조회
 * 비활성 가게가 빠져 contents가 비어 있어도 다음 페이지가 있을 수 있어 cursor로만 종료를 판단합니다.
 * 커서가 무효(invalid_cursor)하면 처음부터 다시 조회해 목록을 교체합니다.
 */
const searchRanking = async (rankingType: StoreRankingType, cursor: string | null): Promise<SearchResult> => {
  let response = await rankingApi.getStoreRanking(rankingType, cursor, PAGE_SIZE);
  const restarted = !response.ok && response.error === 'invalid_cursor' && Boolean(cursor);
  if (restarted) {
    response = await rankingApi.getStoreRanking(rankingType, null, PAGE_SIZE);
  }

  if (!response.ok) {
    throw new Error('Store ranking failed');
  }

  const {contents, cursor: responseCursor} = response.data;
  const hasMore = Boolean(responseCursor?.hasMore && responseCursor.nextCursor);

  return {
    ok: true,
    data: {
      results: contents || [],
      hasMore,
      nextCursor: hasMore ? responseCursor.nextCursor : null,
      replace: restarted
    }
  };
};

export const storeSearchAdapter = {
  // 검색 함수
  searchFunction: async ({
                           searchType,
                           searchQuery,
                           cursor,
                           targetStores,
                           rankingType
                         }: SearchParams): Promise<SearchResult> => {
    let response: any;

    if (searchType === STORE_SEARCH_TYPES.KEYWORD && rankingType) {
      return searchRanking(rankingType, cursor);
    }

    if (searchType === STORE_SEARCH_TYPES.KEYWORD) {
      response = searchQuery.trim()
        ? await storeApi.searchStores(searchQuery.trim(), cursor, PAGE_SIZE, targetStores)
        : await storeApi.getStores(cursor, PAGE_SIZE, targetStores);

      if (!response.ok) {
        throw new Error('Store search failed');
      }

      const {contents, cursor: responseCursor} = response.data;

      // 페이징 종료 조건: nextCursor가 없거나 결과가 비어있으면 더 이상 데이터 없음
      const hasMore = Boolean(
        responseCursor?.nextCursor &&
        contents &&
        contents.length > 0 &&
        responseCursor.hasMore !== false
      );

      return {
        ok: true,
        data: {
          results: contents || [],
          hasMore,
          nextCursor: hasMore ? responseCursor.nextCursor : null
        }
      };
    } else if (searchType === STORE_SEARCH_TYPES.STORE_ID) {
      // 가게 ID 검색: 쉼표로 구분된 ID들을 파싱
      const storeIds = searchQuery.split(',').map(id => id.trim()).filter(id => id);

      // 각 ID에 대해 API 호출
      const storePromises = storeIds.map(storeId => storeApi.getStoreDetail(storeId));
      const storeResponses = await Promise.all(storePromises);

      // 성공한 결과만 필터링
      const stores = storeResponses
        .filter(res => res?.ok && res?.data)
        .map(res => res.data)
        .filter(store => !targetStores?.length || targetStores.includes(store.storeType));

      // ID 검색은 페이징 없음 (한 번에 모든 결과 반환)
      return {
        ok: true,
        data: {
          results: stores,
          hasMore: false,
          nextCursor: null
        }
      };
    } else {
      response = await storeApi.getStores(cursor, PAGE_SIZE, targetStores);

      if (!response.ok) {
        throw new Error('Store search failed');
      }

      const {contents, cursor: responseCursor} = response.data;

      // 페이징 종료 조건: nextCursor가 없거나 결과가 비어있으면 더 이상 데이터 없음
      const hasMore = Boolean(
        responseCursor?.nextCursor &&
        contents &&
        contents.length > 0 &&
        responseCursor.hasMore !== false
      );

      return {
        ok: true,
        data: {
          results: contents || [],
          hasMore,
          nextCursor: hasMore ? responseCursor.nextCursor : null
        }
      };
    }
  },

  // 검증 함수
  validateSearch: (searchType: StoreSearchType, searchQuery: string): string | null => {
    if (searchType === STORE_SEARCH_TYPES.KEYWORD || searchType === STORE_SEARCH_TYPES.STORE_ID) {
      return validateStoreSearch(searchType, searchQuery);
    }
    return null;
  },

  // 검색 옵션
  searchOptions: [
    {value: STORE_SEARCH_TYPES.RECENT, label: '최신순 조회'},
    {value: STORE_SEARCH_TYPES.KEYWORD, label: '키워드 검색'},
    {value: STORE_SEARCH_TYPES.STORE_ID, label: '가게 ID 검색'}
  ],

  // 기본 설정
  defaultSearchType: STORE_SEARCH_TYPES.KEYWORD,
  errorMessage: '가게 정보를 불러오는 중 오류가 발생했습니다.'
};
