import {useEffect, useRef, useState} from 'react';
import {InfiniteScrollConfig} from '@/types/common';

/**
 * Infinite Scroll Hook
 * IntersectionObserver를 사용하여 스크롤 하단 도달 시 자동으로 다음 페이지를 로드합니다.
 *
 * @param hasMore - 더 로드할 데이터가 있는지 여부
 * @param isLoading - 현재 로딩 중인지 여부
 * @param onLoadMore - 다음 페이지 로드 함수
 * @param threshold - Intersection 감지 threshold (기본값: 0.1)
 * @param rootMargin - IntersectionObserver rootMargin (기본값: undefined)
 *
 * @returns scrollContainerRef - 스크롤 컨테이너에 연결할 ref
 *   연결하지 않으면 페이지 뷰포트를 기준으로 감지합니다.
 * @returns loadMoreRef - 감지 대상 요소에 연결할 ref
 */
export const useInfiniteScroll = ({
                                    hasMore,
                                    isLoading,
                                    onLoadMore,
                                    threshold = 0.1,
                                    rootMargin
                                  }: InfiniteScrollConfig) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  // 조건부 렌더링으로 감지 요소가 교체되어도 새 요소를 관찰합니다.
  const [loadMoreTarget, loadMoreRef] = useState<HTMLDivElement | null>(null);

  // 모든 동적 값을 ref로 관리하여 Observer 재생성 방지
  const onLoadMoreRef = useRef(onLoadMore);
  const hasMoreRef = useRef(hasMore);
  const isLoadingRef = useRef(isLoading);

  // 최신 값으로 ref 업데이트
  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  // 대상이 실제 DOM에 연결된 뒤 생성하므로 늦게 나타나는 요소도 감지합니다.
  // 로딩이 끝날 때마다 다시 관찰합니다. IntersectionObserver는 보임 "변화"만 알려주므로,
  // 불러온 뒤에도 감지 요소가 계속 보이면(목록이 화면보다 짧을 때) 추가 로딩이 멈추기 때문입니다.
  // 새 관찰을 시작하면 현재 보임 상태를 즉시 한 번 알려주므로, 여전히 보이면 다음 페이지를 이어서 불러옵니다.
  useEffect(() => {
    if (!loadMoreTarget || !hasMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0];

        // 요소가 화면에 보이고, 더 로드할 데이터가 있으며, 현재 로딩 중이 아닐 때 로드
        // ref를 통해 항상 최신 값 확인
        if (firstEntry.isIntersecting && hasMoreRef.current && !isLoadingRef.current) {
          onLoadMoreRef.current();
        }
      },
      {
        root: scrollContainerRef.current,
        threshold,
        rootMargin
      }
    );

    observer.observe(loadMoreTarget);

    // cleanup 함수
    return () => {
      observer.disconnect();
    };
  }, [hasMore, isLoading, loadMoreTarget, threshold, rootMargin]);

  return {
    scrollContainerRef,
    loadMoreRef
  };
};

export default useInfiniteScroll;
