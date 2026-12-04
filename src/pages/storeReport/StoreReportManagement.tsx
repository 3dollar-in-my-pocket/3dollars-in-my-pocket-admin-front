import {useCallback, useState} from 'react';
import storeReportApi from '@/api/storeReportApi';
import {StoreReport} from '@/types/report';
import {getReportReasonBadgeClass} from '@/utils/display/reportDisplay';
import useInfiniteScroll from '@/hooks/useInfiniteScroll';
import useCursorPagination from '@/hooks/useCursorPagination';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import UserDetailModal from '@/pages/user/UserDetailModal';
import StoreDetailModal from '@/pages/store/StoreDetailModal';
import StoreActivityCard, {ActivityCardFooter} from '@/components/store/StoreActivityCard';


const StoreReportManagement = () => {
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedStore, setSelectedStore] = useState<any>(null);

  const fetchReports = useCallback(
    (cursor: string | null) => storeReportApi.getAllStoreReports(cursor, 20),
    []
  );

  const {
    items: reports,
    isLoading,
    hasMore,
    error,
    refresh,
    loadMore
  } = useCursorPagination<StoreReport>({
    fetcher: fetchReports,
    errorMessage: '가게 신고 이력을 불러오는데 실패했습니다.'
  });

  const {loadMoreRef} = useInfiniteScroll({
    hasMore,
    isLoading,
    onLoadMore: loadMore,
    threshold: 0.1
  });

  const handleReporterClick = (reporter: StoreReport['reporter']) => {
    if (!reporter) return;
    setSelectedUser(reporter);
  };

  const handleStoreClick = (store: StoreReport['store']) => {
    if (!store) return;
    setSelectedStore(store);
  };

  const SkeletonCard = () => (
    <div className="col-12 col-lg-6">
      <div className="item-card h-100">
        <div className="item-card__body">
          <div className="d-flex gap-2 mb-2">
            <div className="skeleton-line" style={{width: '80px'}}/>
            <div className="skeleton-line" style={{width: '100px'}}/>
          </div>
          <div className="skeleton-line mb-2" style={{width: '50%'}}/>
          <div className="skeleton-line" style={{width: '100%', height: '40px'}}/>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader
        description="전체 가게에 접수된 신고 이력입니다. 가게명 또는 신고자를 눌러 상세 정보를 확인할 수 있습니다."
        actions={
          <button className="btn btn-outline-primary" onClick={refresh} disabled={isLoading}>
            <i className="bi bi-arrow-clockwise me-1"/>
            새로고침
          </button>
        }
      />

      <SectionCard
        title="가게 신고 이력"
        icon="bi-flag-fill"
        aside={reports.length > 0 && (
          <span className="page-count">{reports.length.toLocaleString()}{hasMore ? '+' : ''}건</span>
        )}
      >
        <div>
          {error ? (
            <ErrorState message={error} onRetry={refresh}/>
          ) : reports.length === 0 && !isLoading ? (
            <EmptyState
              icon="bi-flag"
              title="신고 이력이 없습니다"
              description="등록된 가게 신고 이력이 없습니다."
            />
          ) : (
            <div className="row g-3">
              {isLoading && reports.length === 0
                ? Array.from({length: 6}).map((_, i) => <SkeletonCard key={i}/>)
                : reports.map((report) => (
                  <div key={report.reportId} className="col-12 col-lg-6">
                    <StoreActivityCard
                      store={report.store ?? null}
                      onStoreClick={handleStoreClick}
                      footer={(
                        <ActivityCardFooter author={report.reporter} authorLabel="신고자" authorFallback="알 수 없음"
                                            onAuthorClick={handleReporterClick} date={report.createdAt}/>
                      )}
                    >
                      <div>
                        <span className={`badge ${getReportReasonBadgeClass(report.reason.type)}`}>
                          <i className="bi bi-flag me-1"/>
                          {report.reason.description}
                        </span>
                      </div>
                      {!report.store && (
                        <p className="item-card__desc m-0">가게 ID: {report.storeId}</p>
                      )}
                    </StoreActivityCard>
                  </div>
                ))
              }
            </div>
          )}

          {hasMore && reports.length > 0 && (
            <div ref={loadMoreRef} className="text-center py-3">
              {isLoading && (
                <div className="spinner-border spinner-border-sm text-primary" role="status">
                  <span className="visually-hidden">불러오는 중</span>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {selectedUser && (
        <UserDetailModal
          show={!!selectedUser}
          user={selectedUser}
          onHide={() => setSelectedUser(null)}
          onStoreClick={(store: any) => {
            setSelectedUser(null);
            setSelectedStore(store);
          }}
        />
      )}

      {selectedStore && (
        <StoreDetailModal
          show={!!selectedStore}
          store={selectedStore}
          onHide={() => setSelectedStore(null)}
          onAuthorClick={(user: any) => {
            setSelectedStore(null);
            setSelectedUser(user);
          }}
          onStoreDeleted={() => setSelectedStore(null)}
        />
      )}
    </div>
  );
};

export default StoreReportManagement;
