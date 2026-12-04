import React from 'react';
import StoreActivityCard from '@/components/store/StoreActivityCard';
import {SimpleStore} from '@/types/store';
import {StorePost} from '@/types/storePost';
import {
  getPostImageSections,
  getStickerEmoji,
  getTotalStickerCount,
  isPostEdited
} from '@/utils/display/storePostDisplay';
import ImageStrip from '@/components/common/ImageStrip';
import RelativeTime from '@/components/common/RelativeTime';

interface StorePostItemProps {
  post: StorePost;
  /** 카드 클릭 콜백. 전달하면 카드가 클릭 가능해집니다. */
  onClick?: ((post: StorePost) => void) | null;
  /** 가게명 클릭 콜백. 전체 가게 조회 응답(store 포함)에서만 사용됩니다. */
  onStoreClick?: (store: SimpleStore) => void;
}

const StorePostItem: React.FC<StorePostItemProps> = ({post, onClick, onStoreClick}) => {
  const imageSections = getPostImageSections(post);
  const totalStickers = getTotalStickerCount(post);
  return (
    <StoreActivityCard
      // 가게 단위 API(가게 상세 안의 이력)는 store가 null이라 가게 영역을 숨깁니다.
      store={post.store || undefined}
      onStoreClick={onStoreClick}
      onClick={onClick ? () => onClick(post) : undefined}
      footer={(
        <>
          <span>
            {post.isOwner && (
              <span className="badge bg-success-subtle text-success-emphasis me-2">
                <i className="bi bi-person-badge me-1"/>사장님
              </span>
            )}
            반응 {totalStickers}개
          </span>
          <span className="flex-shrink-0">
            <RelativeTime date={post.createdAt}/>
            {isPostEdited(post) && ' · 수정됨'}
          </span>
        </>
      )}
    >
      {post.body && <p className="store-post__body mb-0">{post.body}</p>}

      {imageSections.length > 0 && (
        <ImageStrip>
          {imageSections.map((section, index) => (
            <div key={index} className="store-post__image">
              <img src={section.url} alt={`소식 이미지 ${index + 1}`} loading="lazy"/>
            </div>
          ))}
        </ImageStrip>
      )}

      {post.stickers && post.stickers.length > 0 && (
        <div className="store-post__stickers mt-0">
          {post.stickers.map((sticker, index) => (
            <span
              key={index}
              className={`store-post__sticker${sticker.reactedByMe ? ' store-post__sticker--reacted' : ''}`}
            >
              <span aria-hidden="true">{sticker.emoji || getStickerEmoji(sticker.stickerId)}</span>
              {sticker.count}
            </span>
          ))}
        </div>
      )}
    </StoreActivityCard>
  );
};

export default StorePostItem;
