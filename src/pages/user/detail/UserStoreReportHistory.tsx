import {useCallback} from 'react';
import storeReportApi from "@/api/storeReportApi";
import {getReportReasonBadgeClass} from '@/utils/display/reportDisplay';
import HistoryPanel from "@/components/common/HistoryPanel";
import useCursorPagination from "@/hooks/useCursorPagination";

import {StoreReport, StoreReportReason} from "@/types/report";
import {SimpleStore} from "@/types/store";
import RelativeTime from '@/components/common/RelativeTime';
import StoreActivityCard from '@/components/store/StoreActivityCard';

interface UserStoreReportHistoryProps {
  userId: string;
  /** 탭이 활성 상태일 때만 조회합니다. */
  isActive?: boolean;
  /** 가게 클릭 핸들러. 호출부에 따라 null/undefined가 전달됩니다. */
  onStoreClick?: ((store: SimpleStore) => void) | null;
}

const UserStoreReportHistory = ({userId, isActive, onStoreClick}: UserStoreReportHistoryProps) => {
  const getReasonBadge = (reason?: StoreReportReason) => {
    if (!reason) return null;

    const reasonText = reason.description
    // getReportReasonBadgeClass는 'bg-primary' 형태를 반환하므로 subtle 배지 클래스로 변환한다
    const color = getReportReasonBadgeClass(reason.type).replace('bg-', '')

    return (
      <span className={`badge bg-${color}-subtle text-${color}-emphasis`}>
        {reasonText}
      </span>
    );
  };


  const fetchUserReports = useCallback(
    (cursor: string | null) => storeReportApi.getUserStoreReports(userId, cursor, 20),
    [userId]
  );

  const {
    items: reports,
    isLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error,
    refresh,
    loadMore: handleLoadMore
  } = useCursorPagination<StoreReport>({
    fetcher: fetchUserReports,
    enabled: Boolean(userId && isActive),
    deps: [userId],
    errorMessage: '신고 이력을 불러오는데 실패했습니다.'
  });

  return (
    <HistoryPanel
      title="가게 신고 이력"
      icon="bi-shield-exclamation"
      count={reports.length}
      totalCount={totalCount}
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      error={error}
      onRefresh={refresh}
      onLoadMore={handleLoadMore}
      emptyTitle="신고한 가게가 없습니다"
      emptyDescription="아직 신고한 가게가 없습니다."
    >
      {reports.map((report, index) => (
        <StoreActivityCard
          key={report.reportId || index}
          store={report.store ?? null}
          onStoreClick={onStoreClick || undefined}
          className="mb-3"
          footer={(
            <>
              <span className="font-monospace">#{report.reportId}</span>
              <span className="flex-shrink-0"><RelativeTime date={report.createdAt}/> 신고</span>
            </>
          )}
        >
          <div>{getReasonBadge(report.reason)}</div>
        </StoreActivityCard>
      ))}
    </HistoryPanel>
  );
};

export default UserStoreReportHistory;
