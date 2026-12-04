import StoreStatusBadge from '@/components/common/badges/StoreStatusBadge';
import {useCallback, useState} from 'react';
import {toast} from 'react-toastify';

import reviewApi from "@/api/reviewApi";
import HistoryPanel from "@/components/common/HistoryPanel";
import useCursorPagination from "@/hooks/useCursorPagination";
import {Review, ReviewStatus} from "@/types/review";
import {SimpleStore} from "@/types/store";
import useConfirm from "@/hooks/useConfirm";
import ImageStrip from '@/components/common/ImageStrip';
import StoreActivityCard from '@/components/store/StoreActivityCard';
import RelativeTime from '@/components/common/RelativeTime';
import StoreActivityIcon from '@/components/common/badges/StoreActivityIcon';

interface UserReviewHistoryProps {
  userId: string;
  /** 탭이 활성 상태일 때만 조회합니다. */
  isActive?: boolean;
  /** 가게 클릭 핸들러. 호출부에 따라 null/undefined가 전달됩니다. */
  onStoreClick?: ((store: SimpleStore) => void) | null;
}

const UserReviewHistory = ({userId, isActive, onStoreClick}: UserReviewHistoryProps) => {
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const confirm = useConfirm();
  const [showModal, setShowModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchUserReviews = useCallback(
    (cursor: string | null) => reviewApi.getUserReviews(userId, cursor, 20),
    [userId]
  );

  const {
    items: reviews,
    isLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error,
    refresh,
    loadMore
  } = useCursorPagination<Review>({
    fetcher: fetchUserReviews,
    enabled: Boolean(userId && isActive),
    deps: [userId]
  });

  const handleReviewClick = (review: Review) => {
    setSelectedReview(review);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedReview(null);
  };

  const getReviewStatusBadge = (status?: ReviewStatus) => {
    if (!status) return null;

    let badgeClass, statusText, iconClass;

    switch (status) {
      case 'POSTED':
        badgeClass = 'bg-success-subtle text-success-emphasis';
        statusText = '활성화된 리뷰';
        iconClass = 'bi-check-circle';
        break;
      case 'FILTERED':
        badgeClass = 'bg-warning-subtle text-warning-emphasis';
        statusText = '블라인드된 리뷰';
        iconClass = 'bi-eye-slash';
        break;
      case 'DELETED':
        badgeClass = 'bg-danger-subtle text-danger-emphasis';
        statusText = '삭제된 리뷰';
        iconClass = 'bi-x-circle';
        break;
      default:
        badgeClass = 'bg-secondary-subtle text-secondary-emphasis';
        statusText = '알 수 없음';
        iconClass = 'bi-question-circle';
    }

    return (
      <span className={`badge ${badgeClass}`}>
        <i className={`bi ${iconClass} me-1`}/>
        {statusText}
      </span>
    );
  };

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <i
          key={i}
          className={`bi ${i <= rating ? 'bi-star-fill text-warning' : 'bi-star text-muted'}`}
        />
      );
    }
    return stars;
  };

  // 리뷰 삭제 핸들러
  const handleDeleteReview = async () => {
    if (!selectedReview) return;
    if (!await confirm({
      title: '리뷰 삭제',
      message: '정말로 이 리뷰를 삭제하시겠습니까?',
      confirmLabel: '삭제',
      variant: 'danger',
      irreversible: true
    })) return;
    setIsDeleting(true);
    try {
      const response = await reviewApi.blindStoreReview(selectedReview.reviewId);
      if (!response.ok) {
        return;
      }
      toast.success('리뷰가 성공적으로 삭제되었습니다.');
      handleCloseModal();
      refresh();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <HistoryPanel
        title="작성한 리뷰"
        icon="bi-chat-square-text"
        count={reviews.length}
        totalCount={totalCount}
        hasMore={hasMore}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        error={error}
        onRefresh={refresh}
        onLoadMore={loadMore}
        emptyTitle="작성한 리뷰가 없습니다"
        emptyDescription="아직 작성한 리뷰가 없습니다."
      >
        {reviews.map((review) => (
          <StoreActivityCard
            key={review.reviewId}
            store={review.store ?? null}
            onStoreClick={onStoreClick || undefined}
            onClick={() => handleReviewClick(review)}
            deleted={review.status === 'DELETED'}
            deletedLabel="삭제된 리뷰"
            className="mb-3"
            footer={(
              <>
                <span><i className="bi bi-chat-square-text me-1"/>작성한 리뷰</span>
                {review.createdAt && <RelativeTime date={review.createdAt}/>}
              </>
            )}
          >
            <div className="d-flex align-items-center flex-wrap gap-2">
              <span className="rating-badge">
                {renderStars(review.rating)}
                {review.rating}점
              </span>
              {review.status === 'FILTERED' && (
                <span className="badge bg-warning-subtle text-warning-emphasis" title="블라인드 처리된 리뷰">
                  <i className="bi bi-eye-slash-fill me-1"/>블라인드
                </span>
              )}
            </div>

            <div className="detail-value-strong detail-value-strong--text">
              {review.contents || '리뷰 내용이 없습니다.'}
            </div>

            {review.images && review.images.length > 0 && (
              <ImageStrip>
                {review.images.map((image, idx) => (
                  <div key={idx} className="review-thumb">
                    <img
                      src={image.imageUrl}
                      alt={`리뷰 이미지 ${idx + 1}`}
                      loading="lazy"
                      onError={(e: any) => {
                        e.target.style.visibility = 'hidden';
                      }}
                    />
                  </div>
                ))}
              </ImageStrip>
            )}
          </StoreActivityCard>
        ))}
      </HistoryPanel>

      {/* 리뷰 상세 모달 */}
      {showModal && selectedReview && (
        <div
          className="modal fade show"
          style={{display: 'block', backgroundColor: 'rgba(0,0,0,0.5)'}}
          onClick={handleCloseModal}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="bi bi-chat-square-text text-primary me-2"/>
                  리뷰 상세 정보
                </h5>
                <button type="button" className="btn-close" onClick={handleCloseModal} disabled={isDeleting}/>
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">가게명</label>
                    <p className="form-control-plaintext">{selectedReview.store?.name || '가게 이름 없음'}</p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">리뷰 평점</label>
                    <div>
                      <span className="rating-badge">
                        {renderStars(selectedReview.rating)}
                        {selectedReview.rating ? selectedReview.rating.toFixed(1) : '0.0'}점
                      </span>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">주소</label>
                    <p className="form-control-plaintext">
                      {selectedReview.store?.address?.fullAddress || '주소 정보 없음'}
                    </p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">리뷰 상태</label>
                    <div>
                      {getReviewStatusBadge(selectedReview.status)}
                    </div>
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-bold">가게 상태</label>
                    <div className="d-flex gap-2 flex-wrap">
                      <StoreStatusBadge status={selectedReview.store?.status}/>
                      <StoreActivityIcon activitiesStatus={selectedReview.store?.activitiesStatus}/>
                    </div>
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-bold">가게 카테고리</label>
                    <div className="d-flex flex-wrap gap-2">
                      {selectedReview.store?.categories?.map((category, idx) => (
                        <span key={idx} className="badge bg-primary-subtle text-primary-emphasis">
                          {category?.name || '카테고리'}
                        </span>
                      )) || <span className="text-muted">카테고리 정보 없음</span>}
                    </div>
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-bold">리뷰 내용</label>
                    <div className="detail-value-strong detail-value-strong--text">
                      {selectedReview.contents || '리뷰 내용이 없습니다.'}
                    </div>
                  </div>
                  {selectedReview.images && selectedReview.images.length > 0 && (
                    <div className="col-12">
                      <label className="form-label fw-bold">리뷰 이미지 ({selectedReview.images.length}개)</label>
                      <ImageStrip>
                        {selectedReview.images.map((image, idx) => (
                          <div key={idx}>
                            <div className="store-post__image">
                              <img
                                src={image.imageUrl}
                                alt={`리뷰 이미지 ${idx + 1}`}
                                loading="lazy"
                                onError={(e: any) => {
                                  e.target.src = '/placeholder-image.png';
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </ImageStrip>
                    </div>
                  )}
                  <div className="col-md-6">
                    <label className="form-label fw-bold">등록일시</label>
                    <p className="form-control-plaintext"><RelativeTime date={selectedReview.createdAt}/></p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">수정일시</label>
                    <p className="form-control-plaintext"><RelativeTime date={selectedReview.updatedAt}/></p>
                  </div>
                </div>
              </div>
              <div className="modal-footer d-flex justify-content-between">
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDeleteReview}
                  disabled={isDeleting || selectedReview?.status !== 'POSTED'}
                >
                  {isDeleting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"/>
                      블라인드 중...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-eye-slash me-2"/>
                      리뷰 블라인드
                    </>
                  )}
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal} disabled={isDeleting}>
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

export default UserReviewHistory;
