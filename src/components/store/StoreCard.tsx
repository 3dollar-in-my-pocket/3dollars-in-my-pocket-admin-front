import {formatRating} from '@/utils/formatUtils';
import {
  getCategoryIcon,
  getLabelBadgeClass,
  getLabelDisplayName,
  getLabelIcon
} from '@/utils/display/storeDisplay';
import ItemCard from '@/components/common/ItemCard';
import {SimpleStore, STORE_STATUS, StoreMetadata, StoreOverview} from '@/types/store';
import {BulkSelectHandler} from '@/types/common';
import ImageStrip from '@/components/common/ImageStrip';
import RelativeTime from '@/components/common/RelativeTime';
import {getStoreAppLink} from '@/constants/appLink';
import StoreActivityIcon from '@/components/common/badges/StoreActivityIcon';
import StoreStatusBadge from '@/components/common/badges/StoreStatusBadge';
import StoreTypeBadge from '@/components/common/badges/StoreTypeBadge';

/** 목록·검색·랭킹 응답은 개요 필드를 함께 주고, 그 외(동네 인기 가게, ID 검색)는 일부만 있습니다. */
type StoreCardStore = SimpleStore & Partial<Pick<StoreOverview, 'activityMetrics' | 'recentImages' | 'recentReviews'>>
  & { metadata?: StoreMetadata };

interface StoreCardProps<T extends StoreCardStore> {
  store: T;
  onClick: (store: T) => void;
  /** 목록에서 삭제 처리된 가게를 비활성 상태로 표시할 때 사용 */
  isDeleted?: boolean;
  selected?: boolean;
  onSelect?: BulkSelectHandler<number>;
  /** 목록 내 순서 (Shift + 클릭 범위 선택에 사용) */
  index?: number;
  /** 랭킹 순 조회일 때 표시할 순위 */
  rank?: number;
}

/** 카드에 한 번에 노출하는 카테고리 개수 */
const VISIBLE_CATEGORIES = 2;

const METADATA_COUNTS: { key: keyof StoreMetadata; label: string; icon: string }[] = [
  {key: 'subscriberCount', label: '구독', icon: 'bi-bookmark-heart'},
  {key: 'reportCount', label: '신고', icon: 'bi-flag'}
];

const formatNumber = (value?: number) => (value ?? 0).toLocaleString();

const getLatestActivity = (store: StoreCardStore) => {
  if (!store.recentReviews || !store.recentImages) return undefined;

  const activities = [
    {label: '가게 정보 수정', date: store.updatedAt},
    ...store.recentReviews.map(({createdAt}) => ({label: '리뷰 등록', date: createdAt})),
    ...store.recentImages.map(({createdAt}) => ({label: '이미지 리뷰 등록', date: createdAt}))
  ];

  let latestActivity: {label: string; date: string} | undefined;
  let latestTime = -Infinity;
  for (const {label, date} of activities) {
    if (!date) continue;
    const time = Date.parse(date);
    if (time > latestTime) {
      latestTime = time;
      latestActivity = {label, date};
    }
  }
  return latestActivity;
};

const StoreCard = <T extends StoreCardStore>({
                                               store,
                                               onClick,
                                               isDeleted = false,
                                               selected = false,
                                               onSelect,
                                               index,
                                               rank
                                             }: StoreCardProps<T>) => {
  // 활성 가게는 그대로, 삭제·자동 삭제된 가게는 흐리게 처리합니다.
  const isInactive = isDeleted || (Boolean(store.status) && store.status !== STORE_STATUS.ACTIVE);
  const latestActivity = getLatestActivity(store);

  return (
    <div className="col-12 col-md-6 col-xl-4">
      <ItemCard
        item={store}
        onClick={isDeleted ? undefined : onClick}
        muted={isInactive}
        className={`h-100 ${isInactive ? 'store-card--inactive' : ''} ${selected ? 'border border-primary border-2' : ''}`}
      >
        <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-start justify-content-between gap-2">
          <div className="min-w-0">
            <h3 className="item-card__name store-card__title" title={store.name}>
              {rank !== undefined && <span className="store-card__rank" aria-label={`${rank}위`}>{rank}</span>}
              <i className="bi bi-shop text-body-tertiary"/>
              <span className="text-truncate">{store.name}</span>
              <StoreActivityIcon activitiesStatus={store.activitiesStatus}/>
              <StoreTypeBadge storeType={store.storeType} className="flex-shrink-0"/>
            </h3>
            <p className="item-card__desc mb-0 text-truncate" title={store.address?.fullAddress}>
              <i className="bi bi-geo-alt me-1"/>
              {store.address?.fullAddress || '주소 정보 없음'}
            </p>
          </div>
          <div className="d-flex align-items-center justify-content-between justify-content-sm-end gap-2 flex-shrink-0">
          {onSelect && !isDeleted && <button type="button"
            className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-outline-secondary'}`}
            aria-pressed={selected} aria-label={`가게 ${store.storeId} ${selected ? '선택 해제' : '선택'}`}
            onClick={event => { event.stopPropagation(); onSelect(store.storeId, index, event); }}>
            <i className={`bi ${selected ? 'bi-check-square-fill' : 'bi-square'} me-1`}/>
            {selected ? '선택됨' : '선택'}
          </button>}<span className="rating-badge flex-shrink-0">
            <i className="bi bi-star-fill"/>
            {store.rating > 0 ? (
              <>리뷰 {formatRating(store.rating)}{store.metadata && ` (${formatNumber(store.metadata.reviewCount)}개)`}</>
            ) : formatRating(store.rating)}
          </span>
          </div>
        </div>

        <div className="form-chips">
          <StoreStatusBadge status={isDeleted ? STORE_STATUS.DELETED : store.status}/>
          {store.labels?.map((label, idx) => (
            <span key={idx} className={`badge ${getLabelBadgeClass(label)}`}>
              <i className={`bi ${getLabelIcon(label)} me-1`}/>
              {getLabelDisplayName(label)}
            </span>
          ))}
          {store.categories?.slice(0, VISIBLE_CATEGORIES).map((category, idx) => (
            <span key={idx} className="form-chip">
              <i className={`bi ${getCategoryIcon(category.categoryId)}`}/>
              {category?.name}
            </span>
          ))}
          {store.categories && store.categories.length > VISIBLE_CATEGORIES && (
            <span className="form-chip">+{store.categories.length - VISIBLE_CATEGORIES}</span>
          )}
        </div>

        {(store.activityMetrics || store.metadata) && (
          <ul className="store-card__stats">
            {store.activityMetrics && (
              <>
                <li className="store-card__stat" title="최근 1달 조회수 (조회한 유저 수)">
                  <i className="bi bi-eye"/>조회 (1달)
                  <strong>{formatNumber(store.activityMetrics.VIEW_COUNT)}</strong>
                  <span className="store-card__stat-sub">({formatNumber(store.activityMetrics.UNIQUE_VIEW_COUNT)}명)</span>
                </li>
                <li className="store-card__stat" title="최근 1달 방문 성공 / 실패">
                  <i className="bi bi-person-walking"/>방문 (1달)
                  <strong>
                    <span className="text-success">{formatNumber(store.activityMetrics.VISIT_SUCCESS_COUNT)}</span>
                    <span className="store-card__stat-sub">/</span>
                    <span className="text-danger">{formatNumber(store.activityMetrics.VISIT_FAIL_COUNT)}</span>
                  </strong>
                </li>
              </>
            )}
            {store.metadata && METADATA_COUNTS.map(({key, label, icon}) => {
              const isAlert = key === 'reportCount' && store.metadata[key] > 0;
              return (
                <li key={key} className={`store-card__stat${isAlert ? ' store-card__stat--alert' : ''}`}>
                  <i className={`bi ${icon}`}/>{label}
                  <strong>{formatNumber(store.metadata[key])}</strong>
                </li>
              );
            })}
          </ul>
        )}

        {store.recentImages && store.recentImages.length > 0 && (
          <ImageStrip className="store-card__thumbs">
            {store.recentImages.map(image => (
              <figure key={image.imageId} className="store-card__thumb">
                <img src={image.url} alt="가게 최신 이미지" loading="lazy"/>
                <figcaption className="store-card__thumb-date">
                  <RelativeTime date={image.createdAt}/> 등록
                </figcaption>
              </figure>
            ))}
          </ImageStrip>
        )}

        {store.recentReviews && store.recentReviews.length > 0 && (
          <ImageStrip className="store-card__reviews">
            {store.recentReviews.map(review => (
              <div key={review.reviewId} className="store-card__review" title={review.contents || undefined}>
                <div className="store-card__review-head">
                  <span className="store-card__review-rating">
                    <i className="bi bi-star-fill"/>{formatRating(review.rating)}
                  </span>
                  {review.status === 'FILTERED' && (
                    <span className="badge bg-secondary-subtle text-secondary-emphasis">블라인드</span>
                  )}
                  <span className="store-card__review-date"><RelativeTime date={review.createdAt}/></span>
                </div>
                <p className="store-card__review-text">{review.contents || '(내용 없음)'}</p>
              </div>
            ))}
          </ImageStrip>
        )}

        <div className="store-card__footer">
          <div className="item-card__desc mt-0">
            <div>
              <i className="bi bi-calendar3 me-1" aria-hidden="true"/>
              <RelativeTime date={store.createdAt}/> 등록
              {store.updatedAt && <> (<RelativeTime date={store.updatedAt}/> 수정)</>}
            </div>
            {latestActivity && (
              <div className="mt-1">
                <i className="bi bi-clock me-1" aria-hidden="true"/>
                최근 활동 · {latestActivity.label} · <RelativeTime date={latestActivity.date}/>
              </div>
            )}
          </div>
          <a
            href={getStoreAppLink(store.storeId)}
            target="_blank"
            rel="noopener noreferrer"
            className="store-card__link"
            onClick={event => event.stopPropagation()}
            onKeyDown={event => event.stopPropagation()}
          >
            앱에서 가게 보기
            <i className="bi bi-box-arrow-up-right"/>
          </a>
        </div>
      </ItemCard>
    </div>
  );
};

export default StoreCard;
