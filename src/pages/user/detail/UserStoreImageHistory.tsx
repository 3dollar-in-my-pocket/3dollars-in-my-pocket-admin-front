import {useCallback, useMemo, useState} from 'react';
import {toast} from 'react-toastify';
import storeImageApi from "@/api/storeImageApi";

import HistoryPanel from "@/components/common/HistoryPanel";
import useCursorPagination from "@/hooks/useCursorPagination";
import {StoreImage, StoreImageStatus} from "@/types/storeImage";
import {SimpleStore, StoreStatus} from "@/types/store";
import {formatDateTimeKo as formatDateTime} from "@/utils/dateUtils";
import useConfirm from "@/hooks/useConfirm";
import RelativeTime from '@/components/common/RelativeTime';
import StoreStatusBadge from '@/components/common/badges/StoreStatusBadge';
import {useImageViewer} from '@/hooks/useImageViewer';
import StoreActivityCard from '@/components/store/StoreActivityCard';
import StoreImageTile from '@/components/store/StoreImageTile';
import ImageStrip from '@/components/common/ImageStrip';
import {groupConsecutive} from '@/utils/groupUtils';

interface UserStoreImageHistoryProps {
  userId: string;
  /** 탭이 활성 상태일 때만 조회합니다. */
  isActive?: boolean;
  /** 가게 클릭 핸들러. 호출부에 따라 null/undefined가 전달됩니다. */
  onStoreClick?: ((store: SimpleStore) => void) | null;
}

const UserStoreImageHistory = ({userId, isActive, onStoreClick}: UserStoreImageHistoryProps) => {
  const openImageViewer = useImageViewer();
  const [selectedImage, setSelectedImage] = useState<StoreImage | null>(null);
  const confirm = useConfirm();
  const [showModal, setShowModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchStoreImages = useCallback(
    (cursor: string | null) => storeImageApi.getUserStoreImages(userId, cursor, 20),
    [userId]
  );

  const {
    items: storeImages,
    isLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error,
    refresh,
    loadMore
  } = useCursorPagination<StoreImage>({
    fetcher: fetchStoreImages,
    enabled: Boolean(userId && isActive),
    deps: [userId]
  });
  // 가게가 없는(삭제된 가게) 이미지는 서로 묶지 않습니다.
  const imageGroups = useMemo(
    () => groupConsecutive(storeImages, image => image.store?.storeId ?? `image-${image.imageId}`),
    [storeImages]
  );

  const handleImageClick = (storeImage: StoreImage) => {
    setSelectedImage(storeImage);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedImage(null);
  };

  const getImageStatusBadge = (status?: StoreImageStatus) => {
    // 노출 중인 이미지는 라벨 없이 두고, 삭제된 이미지만 표시합니다.
    if (!status || status === 'ACTIVE') return null;
    return (
      <span className="badge bg-secondary-subtle text-secondary-emphasis">
        <i className="bi bi-trash me-1"/>삭제된 이미지
      </span>
    );
  };


  // 이미지 삭제 핸들러
  const handleDeleteImage = async () => {
    if (!selectedImage) return;
    if (!await confirm({
      title: '이미지 삭제',
      message: '정말로 이 이미지를 삭제하시겠습니까?',
      confirmLabel: '삭제',
      variant: 'danger',
      irreversible: true
    })) return;
    setIsDeleting(true);
    try {
      // imageId는 number, API는 경로 파라미터를 string으로 받습니다. (StoreImageManage와 동일 처리)
      const response = await storeImageApi.deleteStoreImage(String(selectedImage.imageId));
      if (response.status >= 400) {
        setIsDeleting(false);
        return;
      }
      toast.success('이미지가 성공적으로 삭제되었습니다.');
      handleCloseModal();
      refresh();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <HistoryPanel
        title="가게 이미지 등록 이력"
        icon="bi-image"
        count={storeImages.length}
        totalCount={totalCount}
        hasMore={hasMore}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        error={error}
        onRefresh={refresh}
        onLoadMore={loadMore}
        emptyTitle="등록한 이미지가 없습니다"
        emptyDescription="아직 등록한 가게 이미지가 없습니다."
      >
        <div className="row g-3">
          {/* 목록 순서를 유지하면서 연속된 같은 가게의 이미지를 한 카드로 묶습니다. */}
          {imageGroups.map(group => {
            const first = group.entries[0].item;
            return (
              <div key={first.imageId} className="col-12 col-lg-6">
                <StoreActivityCard
                  store={first.store ?? null}
                  onStoreClick={onStoreClick}
                  footer={(
                    <>
                      <span><i className="bi bi-images me-1"/>이미지 {group.entries.length}장</span>
                      <RelativeTime date={first.createdAt}/>
                    </>
                  )}
                >
                  <ImageStrip>
                    {group.entries.map(({item: storeImage}) => (
                      <StoreImageTile
                        key={storeImage.imageId}
                        image={storeImage}
                        onClick={handleImageClick}
                        meta={<RelativeTime date={storeImage.createdAt}/>}
                      />
                    ))}
                  </ImageStrip>
                </StoreActivityCard>
              </div>
            );
          })}
        </div>
      </HistoryPanel>

      {showModal && selectedImage && (
        <div
          className="modal fade show"
          style={{display: 'block', backgroundColor: 'rgba(0,0,0,0.5)'}}
          onClick={handleCloseModal}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="bi bi-image text-info me-2"/>
                  가게 이미지 상세
                </h5>
                <button type="button" className="btn-close" onClick={handleCloseModal} disabled={isDeleting}/>
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <div className="store-post__image" style={{aspectRatio: 1}}>
                      <img
                        src={selectedImage.url}
                        alt={`가게 이미지 ${selectedImage.imageId}`}
                        className="zoomable-image"
                        title="클릭하면 크게 보기"
                        onClick={() => openImageViewer([selectedImage.url])}
                        loading="lazy"
                        onError={(e: any) => {
                          e.target.style.display = 'none';
                          e.target.nextElementSibling.style.display = 'flex';
                        }}
                      />
                      <div className="d-none align-items-center justify-content-center w-100 h-100 bg-light text-muted">
                        <div className="text-center">
                          <i className="bi bi-image fs-1"/>
                          <p className="mb-0">이미지를 불러올 수 없습니다</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label fw-bold">이미지 ID</label>
                        <p className="form-control-plaintext">{selectedImage.imageId}</p>
                      </div>
                      <div className="col-12">
                        <label className="form-label fw-bold">이미지 상태</label>
                        <div>
                          {getImageStatusBadge(selectedImage.status)}
                        </div>
                      </div>
                      <div className="col-12">
                        <label className="form-label fw-bold">가게 정보</label>
                        <p className="form-control-plaintext mb-1">{selectedImage.store?.name || '가게명 없음'}</p>
                        <div className="d-flex gap-2 flex-wrap mb-1">
                          <StoreStatusBadge status={selectedImage.store?.status}/>
                        </div>
                        <p className="item-card__desc mt-0">
                          {selectedImage.store?.address?.fullAddress || '주소 정보 없음'}
                        </p>
                      </div>
                      <div className="col-12">
                        <label className="form-label fw-bold">등록일시</label>
                        <p className="form-control-plaintext"><RelativeTime date={selectedImage.createdAt}/></p>
                      </div>
                    </div>
                  </div>

                  {selectedImage.store?.categories && selectedImage.store.categories.length > 0 && (
                    <div className="col-12">
                      <label className="form-label fw-bold">가게 카테고리</label>
                      <div className="d-flex flex-wrap gap-2">
                        {selectedImage.store.categories.map((category, idx) => (
                          <span key={idx} className="badge bg-primary-subtle text-primary-emphasis">
                            {category?.name || '카테고리'}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer d-flex justify-content-between">
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDeleteImage}
                  disabled={isDeleting || selectedImage?.status !== 'ACTIVE'}
                >
                  {isDeleting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"/>
                      삭제 중...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-trash me-2"/>
                      이미지 삭제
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

export default UserStoreImageHistory;
