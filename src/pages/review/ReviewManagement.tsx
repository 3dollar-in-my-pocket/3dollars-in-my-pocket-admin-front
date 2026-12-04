import StoreTypeBadge from '@/components/common/badges/StoreTypeBadge';
import {useCallback, useState} from 'react';
import {Modal} from 'react-bootstrap';
import {toast} from 'react-toastify';
import reviewApi from '@/api/reviewApi';
import {Review} from '@/types/review';
import UserDetailModal from '@/pages/user/UserDetailModal';
import StoreDetailModal from '@/pages/store/StoreDetailModal';
import StoreActivityCard, {ActivityCardFooter} from '@/components/store/StoreActivityCard';
import useInfiniteScroll from '@/hooks/useInfiniteScroll';
import useCursorPagination from '@/hooks/useCursorPagination';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import DetailField from '@/components/common/DetailField';
import BulkSelectionToolbar from '@/components/common/BulkSelectionToolbar';
import useBulkSelection from '@/hooks/useBulkSelection';

import useConfirm from '@/hooks/useConfirm';
import ImageStrip from '@/components/common/ImageStrip';
import RelativeTime from '@/components/common/RelativeTime';

/** 카드에 한 번에 노출하는 이미지 개수 */

/** 블라인드 일괄 처리 API가 한 번에 받을 수 있는 최대 리뷰 수 */
const MAX_BULK_SELECTION = 50;

const STATUS_CONFIG: Record<string, { className: string; icon: string; text: string }> = {
  FILTERED: {className: 'bg-warning-subtle text-warning-emphasis', icon: 'bi-eye-slash-fill', text: '블라인드'},
  DELETED: {className: 'bg-danger-subtle text-danger-emphasis', icon: 'bi-trash-fill', text: '삭제됨'}
};

const ReviewManagement = () => {
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const confirm = useConfirm();
  const [isBlinding, setIsBlinding] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedStore, setSelectedStore] = useState<any>(null);
  const [skeletonCount] = useState(4);

  const fetchReviews = useCallback(
    (cursor: string | null) => reviewApi.getAllStoreReviews(cursor, 20),
    []
  );

  const {
    items: reviews,
    isLoading,
    hasMore,
    error,
    refresh,
    loadMore
  } = useCursorPagination<Review>({
    fetcher: fetchReviews,
    errorMessage: '리뷰를 불러오는데 실패했습니다.'
  });

  // Infinite Scroll 훅 사용
  const {loadMoreRef} = useInfiniteScroll({
    hasMore,
    isLoading,
    onLoadMore: loadMore,
    threshold: 0.1
  });

  // 정상 게시(POSTED) 리뷰는 라벨 없이 두고, 블라인드·삭제만 표시합니다.
  const getStatusBadge = (status: string) => {
    if (status === 'POSTED') return null;
    const config = STATUS_CONFIG[status]
      || {className: 'bg-secondary-subtle text-secondary-emphasis', icon: 'bi-question-circle-fill', text: '알 수 없음'};

    return (
      <span className={`badge ${config.className}`}>
        <i className={`bi ${config.icon} me-1`}/>
        {config.text}
      </span>
    );
  };

  // 스켈레톤 로더 컴포넌트
  const SkeletonCard = () => (
    <div className="col-12 col-lg-6">
      <div className="item-card h-100">
        <div className="item-card__body">
          <div className="d-flex gap-2 mb-2">
            <div className="skeleton-line" style={{width: '80px'}}/>
            <div className="skeleton-line" style={{width: '100px'}}/>
          </div>
          <div className="skeleton-line mb-2" style={{width: '60%'}}/>
          <div className="skeleton-line mb-2" style={{width: '100%', height: '48px'}}/>
          <div className="d-flex gap-2">
            <div className="skeleton-line" style={{width: '64px', height: '64px'}}/>
            <div className="skeleton-line" style={{width: '64px', height: '64px'}}/>
          </div>
        </div>
      </div>
    </div>
  );

  const handleBlindReview = async () => {
    if (!selectedReview) return;

    const confirmed = await confirm({
      title: '리뷰 블라인드',
      message: '정말로 이 리뷰를 블라인드 처리하시겠습니까?',
      details: [
        {label: '작성자', value: selectedReview.writer?.name || '익명 사용자'},
        {label: '내용', value: `${selectedReview.contents?.substring(0, 50)}...`}
      ],
      confirmLabel: '블라인드 처리',
      variant: 'danger',
      irreversible: true
    });

    if (!confirmed) return;

    setIsBlinding(true);
    try {
      const response = await reviewApi.blindStoreReview(selectedReview.reviewId);

      if (response.ok) {
        toast.success('리뷰가 성공적으로 블라인드 처리되었습니다.');
        setSelectedReview(null);
        // 리뷰 목록 새로고침
        refresh();
      }
    } finally {
      setIsBlinding(false);
    }
  };

  const selection = useBulkSelection<Review, number>({
    items: reviews,
    getKey: review => review.reviewId,
    max: MAX_BULK_SELECTION,
    // 삭제된 리뷰는 블라인드 대상이 아닙니다.
    isSelectable: review => review.status !== 'DELETED'
  });
  const selectedIds = selection.selectedList;

  const handleBulkBlind = async () => {
    if (!await confirm({
      title: '리뷰 일괄 블라인드',
      message: `선택한 리뷰 ${selectedIds.length}개를 블라인드 처리하시겠습니까?`,
      confirmLabel: '블라인드 처리',
      variant: 'danger',
      irreversible: true
    })) return;
    setIsBlinding(true);
    try {
      const response = await reviewApi.blindStoreReviewsBulk(selectedIds);
      if (response.ok) {
        toast.success('선택한 리뷰 블라인드 요청이 완료되었습니다.');
        selection.clear();
        refresh();
      }
    } finally { setIsBlinding(false); }
  };

  const handleAuthorClick = (writer: any) => {
    if (writer?.userId) {
      setSelectedUser({
        userId: writer.userId,
        nickname: writer.name || `ID: ${writer.userId}`
      });
    }
  };

  const handleStoreClick = (store: any) => {
    if (store?.storeId) {
      setSelectedStore(store);
    }
  };

  return (
    <div>
      <PageHeader
        description="전체 가게에 등록된 리뷰를 조회하고 블라인드 처리합니다. 스크롤하면 다음 리뷰를 자동으로 불러옵니다."
        actions={
          <button className="btn btn-outline-primary" onClick={refresh} disabled={isLoading}>
            <i className="bi bi-arrow-clockwise me-1"/>
            새로고침
          </button>
        }
      />

      <SectionCard
        title="리뷰 목록"
        icon="bi-chat-square-text-fill"
        aside={reviews.length > 0 && (
          <span className="page-count">{reviews.length.toLocaleString()}{hasMore ? '+' : ''}건</span>
        )}
      >
        {selectedIds.length > 0 && <div className="alert alert-primary bulk-action-bar py-2">
          <strong>{selectedIds.length}개 선택됨</strong><div className="bulk-action-bar__actions">
          <button className="btn btn-sm btn-outline-danger" onClick={handleBulkBlind} disabled={isBlinding}>{isBlinding ? '처리 중...' : '일괄 블라인드'}</button>
          <button className="btn btn-sm btn-outline-secondary" onClick={selection.clear}>선택 해제</button></div>
        </div>}
        {reviews.length > 0 && (
          <BulkSelectionToolbar
            id="review-bulk-select"
            unit="개"
            selectedCount={selection.selectedCount}
            selectableCount={selection.selectableCount}
            isAllSelected={selection.isAllSelected}
            isPartiallySelected={selection.isPartiallySelected}
            onToggleAll={selection.toggleAll}
            onClear={selection.clear}
            max={MAX_BULK_SELECTION}
          />
        )}
        <div>
          {error ? (
            <ErrorState message={error} onRetry={refresh}/>
          ) : reviews.length === 0 && !isLoading ? (
            <EmptyState
              icon="bi-chat-square-text"
              title="등록된 리뷰가 없습니다"
              description="아직 등록된 리뷰가 없습니다."
            />
          ) : (
            <div className="row g-3">
              {reviews.map((review, index) => (
                <div key={review.reviewId} className="col-12 col-lg-6">
                  <StoreActivityCard
                    store={review.store ?? null}
                    onStoreClick={handleStoreClick}
                    onClick={() => setSelectedReview(review)}
                    selected={selection.isSelected(review.reviewId)}
                    deleted={review.status === 'DELETED'}
                    deletedLabel="삭제된 리뷰"
                    headerAction={(
                      <button type="button"
                              className={`btn btn-sm review-select-button ${selection.isSelected(review.reviewId) ? 'btn-primary' : 'btn-outline-secondary'}`}
                              disabled={review.status === 'DELETED'} aria-pressed={selection.isSelected(review.reviewId)}
                              aria-label={`리뷰 ${review.reviewId} ${selection.isSelected(review.reviewId) ? '선택 해제' : '선택'}`}
                              onClick={e => { e.stopPropagation(); selection.toggle(review.reviewId, index, e); }}>
                        <i className={`bi ${selection.isSelected(review.reviewId) ? 'bi-check-square-fill' : 'bi-square'} me-1`}/>
                        {selection.isSelected(review.reviewId) ? '선택됨' : '선택'}
                      </button>
                    )}
                    footer={(
                      <ActivityCardFooter author={review.writer} onAuthorClick={handleAuthorClick}
                                          date={review.createdAt}/>
                    )}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <span className="rating-badge">
                        <i className="bi bi-star-fill"/>
                        {review.rating?.toFixed(1)}
                      </span>
                      {review.status === 'FILTERED' && (
                        <span className="badge bg-warning-subtle text-warning-emphasis" title="블라인드 처리된 리뷰">
                          <i className="bi bi-eye-slash-fill me-1"/>블라인드
                        </span>
                      )}
                    </div>

                    {review.contents && (
                      <p className="item-card__desc m-0 text-clamp-3">{review.contents}</p>
                    )}

                    {review.images && review.images.length > 0 && (
                      <ImageStrip>
                        {review.images.map((image, imgIndex) => (
                          <div key={imgIndex} className="review-thumb">
                            <img
                              src={image.imageUrl}
                              alt={`리뷰 이미지 ${imgIndex + 1}`}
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
                </div>
              ))}
            </div>
          )}

          {/* 초기 로딩 - 스켈레톤 */}
          {isLoading && reviews.length === 0 && (
            <div className="row g-3">
              {Array.from({length: skeletonCount}).map((_, idx) => (
                <SkeletonCard key={`skeleton-init-${idx}`}/>
              ))}
            </div>
          )}

          {/* Intersection Observer 타겟 - 항상 렌더링 */}
          <div
            ref={loadMoreRef}
            className="text-center py-3"
            style={{display: hasMore && reviews.length > 0 ? 'block' : 'none'}}
          >
            {isLoading && (
              <>
                <span className="spinner-border spinner-border-sm text-primary me-2" role="status"/>
                <span className="small text-muted">더 불러오는 중...</span>
              </>
            )}
          </div>
        </div>
      </SectionCard>

      {/* 리뷰 상세 모달 */}
      <Modal
        show={!!selectedReview}
        onHide={() => setSelectedReview(null)}
        centered
        size="lg"
        scrollable
        className="app-modal"
      >
        <Modal.Header closeButton>
          <div className="min-w-0">
            <Modal.Title as="h2">
              <i className="bi bi-chat-square-text"/>
              리뷰 상세
            </Modal.Title>
            {selectedReview && (
              <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
                <span className="rating-badge">
                  <i className="bi bi-star-fill"/>
                  {selectedReview.rating?.toFixed(1)}
                </span>
                {getStatusBadge(selectedReview.status)}
              </div>
            )}
          </div>
        </Modal.Header>
        {selectedReview && (
          <Modal.Body>
            <div className="row g-3">
              <DetailField label="작성자" className="col-12 col-md-6">
                {selectedReview.writer && (
                  <button
                    type="button"
                    className="btn btn-link p-0 align-baseline"
                    onClick={() => handleAuthorClick(selectedReview.writer)}
                  >
                    {selectedReview.writer.name || '익명 사용자'}
                    <i className="bi bi-box-arrow-up-right ms-1 small"/>
                  </button>
                )}
              </DetailField>
              <DetailField label="작성자 ID / 소셜" className="col-12 col-md-6" monospace>
                {selectedReview.writer?.userId
                  && `${selectedReview.writer.userId} / ${selectedReview.writer.socialType || '-'}`}
              </DetailField>
              <DetailField label="가게" className="col-12 col-md-6">
                {selectedReview.store && (
                  <button
                    type="button"
                    className="btn btn-link p-0 align-baseline"
                    onClick={() => handleStoreClick(selectedReview.store)}
                  >
                    {selectedReview.store.name}
                    <i className="bi bi-box-arrow-up-right ms-1 small"/>
                  </button>
                )}
              </DetailField>
              <DetailField label="가게 ID / 타입" className="col-12 col-md-6">
                {selectedReview.store?.storeId && (
                  <span className="d-inline-flex align-items-center gap-2">
                    <span className="font-monospace small">{selectedReview.store.storeId}</span>
                    <StoreTypeBadge storeType={selectedReview.store.storeType} size="sm"/>
                  </span>
                )}
              </DetailField>
              <DetailField label="작성일" className="col-12 col-md-6">
                <RelativeTime date={selectedReview.createdAt}/>
              </DetailField>
              <DetailField label="수정일" className="col-12 col-md-6">
                <RelativeTime date={selectedReview.updatedAt}/>
              </DetailField>

              <DetailField label="리뷰 내용" className="col-12">
                {selectedReview.contents && (
                  <div className="detail-value-strong detail-value-strong--text">
                    {selectedReview.contents}
                  </div>
                )}
              </DetailField>

              {selectedReview.images && selectedReview.images.length > 0 && (
                <div className="col-12">
                  <span className="detail-field__label">
                    첨부 이미지 {selectedReview.images.length}개
                  </span>
                  <ImageStrip className="mt-1">
                    {selectedReview.images.map((image, index) => (
                      <div key={index}>
                        <div className="review-figure">
                          <img src={image.imageUrl} alt={`리뷰 이미지 ${index + 1}`}/>
                          <span className="review-figure__meta">{image.width} × {image.height}</span>
                        </div>
                      </div>
                    ))}
                  </ImageStrip>
                </div>
              )}
            </div>
          </Modal.Body>
        )}
        <Modal.Footer className="justify-content-between">
          <button
            className="btn btn-outline-danger"
            onClick={handleBlindReview}
            disabled={isBlinding || selectedReview?.status === 'FILTERED'}
          >
            {isBlinding ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"/>
                처리 중...
              </>
            ) : (
              <>
                <i className="bi bi-eye-slash me-1"/>
                {selectedReview?.status === 'FILTERED' ? '이미 블라인드됨' : '리뷰 블라인드'}
              </>
            )}
          </button>
          <button className="btn btn-outline-secondary" onClick={() => setSelectedReview(null)}>
            닫기
          </button>
        </Modal.Footer>
      </Modal>

      {/* 유저 상세 모달 */}
      <UserDetailModal show={!!selectedUser} onHide={() => setSelectedUser(null)} user={selectedUser}
                       onStoreClick={() => {
                       }}/>

      {/* 가게 상세 모달 */}
      <StoreDetailModal
        show={!!selectedStore}
        onHide={() => setSelectedStore(null)}
        store={selectedStore}
        onAuthorClick={handleAuthorClick}
        onStoreDeleted={() => {
        }}
      />
    </div>
  );
};

export default ReviewManagement;
