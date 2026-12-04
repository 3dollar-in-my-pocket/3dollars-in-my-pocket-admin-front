import {useCallback} from 'react';
import storeApi from '@/api/storeApi';
import HistoryPanel from '@/components/common/HistoryPanel';
import useCursorPagination from '@/hooks/useCursorPagination';
import {SimpleStore} from '@/types/store';
import RelativeTime from '@/components/common/RelativeTime';
import StoreActivityCard from '@/components/store/StoreActivityCard';

/** 카드에 한 번에 노출하는 카테고리 개수 */
const VISIBLE_CATEGORIES = 3;

interface UserStoreHistoryProps {
  userId: string;
  /** 탭이 활성 상태일 때만 조회합니다. */
  isActive?: boolean;
  /** 가게 클릭 핸들러. 호출부에 따라 null/undefined가 전달됩니다. */
  onStoreClick?: ((store: SimpleStore) => void) | null;
}

const UserStoreHistory = ({userId, isActive, onStoreClick}: UserStoreHistoryProps) => {
  const fetchUserStores = useCallback(
    (cursor: string | null) => storeApi.getUserStores(userId, cursor, 20),
    [userId]
  );

  const {
    items: stores,
    isLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error,
    refresh,
    loadMore
  } = useCursorPagination<SimpleStore>({
    fetcher: fetchUserStores,
    enabled: Boolean(userId && isActive),
    deps: [userId]
  });

  const handleStoreClick = (store: SimpleStore) => {
    if (onStoreClick) {
      onStoreClick(store);
    }
  };

  return (
    <HistoryPanel
      title="제보한 가게 목록"
      icon="bi-shop"
      count={stores.length}
      totalCount={totalCount}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      error={error}
      onRefresh={refresh}
      onLoadMore={loadMore}
      emptyTitle="제보한 가게가 없습니다"
      emptyDescription="아직 제보한 가게가 없습니다."
    >
      {stores.map((store) => (
        <StoreActivityCard
          key={store.storeId}
          store={store}
          onStoreClick={onStoreClick ? handleStoreClick : undefined}
          onClick={() => handleStoreClick(store)}
          className="mb-3"
          footer={(
            <>
              <span><i className="bi bi-megaphone me-1"/>제보한 가게</span>
              {store.createdAt && <span className="flex-shrink-0"><RelativeTime date={store.createdAt}/> 제보</span>}
            </>
          )}
        >
          <div className="form-chips mt-0">
            <span className="rating-badge">
              <i className="bi bi-star-fill"/>
              {store.rating ? store.rating.toFixed(1) : '0.0'}점
            </span>
            {store.categories?.slice(0, VISIBLE_CATEGORIES).map((category, idx) => (
              <span key={idx} className="form-chip">{category?.name || '카테고리'}</span>
            ))}
            {store.categories && store.categories.length > VISIBLE_CATEGORIES && (
              <span className="form-chip">+{store.categories.length - VISIBLE_CATEGORIES}</span>
            )}
          </div>
        </StoreActivityCard>
      ))}
    </HistoryPanel>
  );
};

export default UserStoreHistory;
