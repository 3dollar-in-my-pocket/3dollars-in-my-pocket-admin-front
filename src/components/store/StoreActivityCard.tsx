import React, {ReactNode} from 'react';
import clsx from 'clsx';
import StoreActivityIcon from '@/components/common/badges/StoreActivityIcon';
import StoreTypeBadge from '@/components/common/badges/StoreTypeBadge';
import RelativeTime from '@/components/common/RelativeTime';
import {SimpleStore, STORE_STATUS} from '@/types/store';

interface StoreActivityCardProps {
  /**
   * 상단 가게 정보. undefined면 가게 영역을 숨기고(가게 상세 안의 이력 등),
   * null이면 "가게 정보 없음"으로 표시합니다.
   */
  store?: SimpleStore | null;
  /** 가게명 클릭 콜백 (가게 상세 모달 열기) */
  onStoreClick?: (store: SimpleStore) => void;
  /** 가게 영역 우측 액션 (예: 선택 버튼) */
  headerAction?: ReactNode;
  /** 삭제된 데이터면 카드 전체를 흐리게 표시합니다. */
  deleted?: boolean;
  /** 흐리게 표시할 때 툴팁·스크린리더에 알려줄 문구 */
  deletedLabel?: string;
  selected?: boolean;
  /** 카드 클릭 콜백. 전달하면 카드가 클릭 가능해집니다. */
  onClick?: () => void;
  /** 하단 메타 영역 (작성자, 작성 시각 등) */
  footer?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/**
 * 가게 활동 데이터(리뷰·이미지·신고·소식·SNS·쿠폰·메시지) 공통 카드.
 * 상단에 구분된 가게 정보 영역, 아래에 데이터 본문과 하단 메타를 배치합니다.
 * 상태는 라벨 대신 화면 표현으로 나타냅니다: 삭제된 데이터는 카드 전체, 삭제된 가게는 가게 영역을 흐리게 표시합니다.
 */
const StoreActivityCard = ({
                             store,
                             onStoreClick,
                             headerAction,
                             deleted = false,
                             deletedLabel = '삭제된 항목',
                             selected = false,
                             onClick,
                             footer,
                             className,
                             children
                           }: StoreActivityCardProps) => {
  const isClickable = Boolean(onClick);
  const isStoreInactive = Boolean(store?.status) && store?.status !== STORE_STATUS.ACTIVE;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isClickable && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      className={clsx(
        'item-card activity-card h-100',
        isClickable && 'item-card--clickable',
        deleted && 'activity-card--deleted',
        selected && 'border border-primary border-2',
        className
      )}
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={handleKeyDown}
      title={deleted ? deletedLabel : undefined}
    >
      {deleted && <span className="visually-hidden">{deletedLabel}</span>}

      {store !== undefined && (
        <div className={clsx('activity-card__store', isStoreInactive && 'activity-card__store--inactive')}
             title={isStoreInactive ? '삭제된 가게' : undefined}>
          <div className="activity-card__store-row">
            {store ? (
              <button
                type="button"
                className="activity-card__store-name"
                disabled={!onStoreClick}
                onClick={(e) => {
                  e.stopPropagation();
                  onStoreClick?.(store);
                }}
              >
                <i className="bi bi-shop"/>
                <span className="text-truncate">{store.name || '가게 이름 없음'}</span>
                {onStoreClick && <i className="bi bi-box-arrow-up-right activity-card__store-link"/>}
              </button>
            ) : (
              <span className="activity-card__store-name activity-card__store-name--empty">
                <i className="bi bi-shop"/>가게 정보 없음
              </span>
            )}
            {store && <StoreActivityIcon activitiesStatus={store.activitiesStatus}/>}
            {store && <StoreTypeBadge storeType={store.storeType} className="flex-shrink-0"/>}
            {isStoreInactive && <span className="visually-hidden">삭제된 가게</span>}
            {headerAction && <div className="activity-card__store-action">{headerAction}</div>}
          </div>
          {store?.address?.fullAddress && (
            <p className="activity-card__store-address">
              <i className="bi bi-geo-alt me-1"/>
              {store.address.fullAddress}
            </p>
          )}
        </div>
      )}

      <div className="activity-card__content">
        {store === undefined && headerAction && <div className="activity-card__content-action">{headerAction}</div>}
        {children}
      </div>

      {footer && <div className="activity-card__footer">{footer}</div>}
    </div>
  );
};

interface ActivityCardFooterProps<T extends { name?: string }> {
  /** 작성자·신고자 등 */
  author?: T | null;
  /** 작성자 앞 문구 (예: 작성자, 신고자) */
  authorLabel?: string;
  /** 작성자가 없을 때 문구 */
  authorFallback?: string;
  onAuthorClick?: (author: T) => void;
  /** 우측에 상대 시간으로 표시할 일시 */
  date?: string | null;
  /** 일시 뒤에 붙일 문구 (예: · 수정됨) */
  dateSuffix?: ReactNode;
}

/** StoreActivityCard 하단 공통 메타: 왼쪽 작성자, 오른쪽 작성 시각 */
export const ActivityCardFooter = <T extends { name?: string }>({
                                                                  author,
                                                                  authorLabel,
                                                                  authorFallback = '익명',
                                                                  onAuthorClick,
                                                                  date,
                                                                  dateSuffix
                                                                }: ActivityCardFooterProps<T>) => (
  <>
    <span className="activity-card__author">
      <i className="bi bi-person"/>
      {authorLabel && <span>{authorLabel}</span>}
      {author && onAuthorClick ? (
        <button
          type="button"
          className="btn btn-link btn-sm p-0 align-baseline activity-card__author-link"
          onClick={(e) => {
            e.stopPropagation();
            onAuthorClick(author);
          }}
        >
          {author.name || authorFallback}
        </button>
      ) : (
        <span>{author?.name || authorFallback}</span>
      )}
    </span>
    {date && (
      <span className="flex-shrink-0">
        <RelativeTime date={date}/>
        {dateSuffix}
      </span>
    )}
  </>
);

export default StoreActivityCard;
