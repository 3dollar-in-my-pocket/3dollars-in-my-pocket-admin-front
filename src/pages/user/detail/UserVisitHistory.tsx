import StoreStatusBadge from '@/components/common/badges/StoreStatusBadge';
import {useCallback, useState} from 'react';
import HistoryPanel from "@/components/common/HistoryPanel";
import useCursorPagination from "@/hooks/useCursorPagination";
import {getVisitIconClass, getVisitTypeBatchClass, getVisitTypeDisplayName} from '@/utils/display/visitDisplay';
import {Visit, VisitType} from "@/types/visit";
import {SimpleStore} from "@/types/store";
import visitApi from "@/api/visitApi";
import RelativeTime from '@/components/common/RelativeTime';
import StoreActivityCard from '@/components/store/StoreActivityCard';
import StoreActivityIcon from '@/components/common/badges/StoreActivityIcon';

interface UserVisitHistoryProps {
  userId: string;
  /** 탭이 활성 상태일 때만 조회합니다. */
  isActive?: boolean;
  /** 가게 클릭 핸들러. 호출부에 따라 null/undefined가 전달됩니다. */
  onStoreClick?: ((store: SimpleStore) => void) | null;
}

const UserVisitHistory = ({userId, isActive, onStoreClick}: UserVisitHistoryProps) => {
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [showModal, setShowModal] = useState(false);

  const fetchUserVisits = useCallback(
    (cursor: string | null) => visitApi.getUserVisits(userId, cursor, 20),
    [userId]
  );

  const {
    items: visits,
    isLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error,
    refresh,
    loadMore
  } = useCursorPagination<Visit>({
    fetcher: fetchUserVisits,
    enabled: Boolean(userId && isActive),
    deps: [userId]
  });

  const handleVisitClick = (visit: Visit) => {
    setSelectedVisit(visit);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedVisit(null);
  };

  const getVisitTypeBadge = (visitType?: VisitType) => {
    if (!visitType) return null;
    // getVisitTypeBatchClass는 'bg-success' 형태를 반환하므로 subtle 배지 클래스로 변환한다
    const color = getVisitTypeBatchClass(visitType.type).replace('bg-', '');
    const statusText = visitType.description || getVisitTypeDisplayName(visitType.type);
    const iconClass = getVisitIconClass(visitType.type);

    return (
      <span className={`badge bg-${color}-subtle text-${color}-emphasis`}>
        <i className={`bi ${iconClass} me-1`}/>
        {statusText}
      </span>
    );
  };


  return (
    <>
      <HistoryPanel
        title="방문 이력"
        icon="bi-geo-alt"
        count={visits.length}
        totalCount={totalCount}
        hasMore={hasMore}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        error={error}
        onRefresh={refresh}
        onLoadMore={loadMore}
        emptyTitle="방문 이력이 없습니다"
        emptyDescription="아직 방문한 가게가 없습니다."
      >
        {visits.map((visit, index) => (
          <StoreActivityCard
            key={visit.visitId || index}
            store={visit.store ?? null}
            onStoreClick={onStoreClick || undefined}
            onClick={() => handleVisitClick(visit)}
            className="mb-3"
            footer={(
              <>
                <span><i className="bi bi-geo-alt me-1"/>방문 인증</span>
                <RelativeTime date={visit.visitDateTime} fallback="방문 시간 없음"/>
              </>
            )}
          >
            <div>{getVisitTypeBadge(visit.visitType)}</div>
          </StoreActivityCard>
        ))}
      </HistoryPanel>

      {/* 방문 이력 상세 모달 */}
      {showModal && selectedVisit && (
        <div
          className="modal fade show"
          style={{display: 'block', backgroundColor: 'rgba(0,0,0,0.5)'}}
          onClick={handleCloseModal}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="bi bi-geo-alt text-warning me-2"/>
                  방문 이력 상세
                </h5>
                <button type="button" className="btn-close" onClick={handleCloseModal}/>
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">가게명</label>
                    <p className="form-control-plaintext">{selectedVisit.store?.name || '가게 이름 없음'}</p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">방문 시간</label>
                    <p className="form-control-plaintext"><RelativeTime date={selectedVisit.visitDateTime} fallback="방문 시간 없음"/></p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">주소</label>
                    <p className="form-control-plaintext">
                      {selectedVisit.store?.address?.fullAddress || '주소 정보 없음'}
                    </p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">가게 평균 평점</label>
                    <div>
                      <span className="rating-badge">
                        <i className="bi bi-star-fill"/>
                        {selectedVisit.store?.rating ? selectedVisit.store.rating.toFixed(1) : '0.0'}점
                      </span>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">방문 결과</label>
                    <div>
                      {getVisitTypeBadge(selectedVisit.visitType)}
                    </div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">가게 상태</label>
                    <div className="d-flex gap-2 flex-wrap">
                      <StoreStatusBadge status={selectedVisit.store?.status}/>
                      <StoreActivityIcon activitiesStatus={selectedVisit.store?.activitiesStatus}/>
                    </div>
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-bold">가게 카테고리</label>
                    <div className="d-flex flex-wrap gap-2">
                      {selectedVisit.store?.categories?.map((category, idx) => (
                        <span key={idx} className="badge bg-primary-subtle text-primary-emphasis">
                          {category?.name || '카테고리'}
                        </span>
                      )) || <span className="text-muted">카테고리 정보 없음</span>}
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  <i className="bi bi-x-lg me-2"/>
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UserVisitHistory;
