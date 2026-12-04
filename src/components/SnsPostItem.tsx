import {ReactNode} from 'react';
import {Badge} from 'react-bootstrap';
import {SNS_PLATFORM_LABELS} from '@/constants/snsPost';
import SnsPostEmbed from '@/components/SnsPostEmbed';
import StoreActivityCard from '@/components/store/StoreActivityCard';
import RelativeTime from '@/components/common/RelativeTime';
import {SimpleStore} from '@/types/store';
import {StorePost} from '@/types/storePost';
import {getSnsPostLink} from '@/utils/display/storePostDisplay';
import {getSnsPostPlatform} from '@/utils/validation/snsPostLinkValidation';
import './SnsPostItem.css';

interface Props {
  post: StorePost;
  /** 우측 액션 영역 (예: 삭제 버튼) */
  actions?: ReactNode;
  /** 가게명 클릭 콜백. 전체 가게 조회 응답(store 포함)에서만 사용됩니다. */
  onStoreClick?: (store: SimpleStore) => void;
  /** 카드 클릭 콜백. 전달하면 카드가 클릭 가능해집니다. */
  onClick?: (post: StorePost) => void;
}

/** SNS 포스트 카드. 전체 가게 조회 응답이면 다른 가게 활동 카드와 같은 가게 정보 영역을 표시한다. */
const SnsPostItem = ({post, actions, onStoreClick, onClick}: Props) => {
  const {platform, url} = getSnsPostLink(post);
  const postUrl = url && getSnsPostPlatform(url) ? url : null;

  return (
    <StoreActivityCard
      // 가게 단위 API(가게 상세 안의 이력)는 store가 null이라 가게 영역을 숨깁니다.
      store={post.store || undefined}
      onStoreClick={onStoreClick}
      onClick={onClick ? () => onClick(post) : undefined}
      className="sns-post-item"
      footer={(
        <>
          <Badge bg="light" text="dark" className="border">{platform ? SNS_PLATFORM_LABELS[platform] : 'SNS'}</Badge>
          <RelativeTime date={post.createdAt}/>
        </>
      )}
    >
      <div className="sns-post-item__heading">
        <div className="flex-grow-1 min-w-0">
          {postUrl ? (
            <a href={postUrl} target="_blank" rel="noopener noreferrer" className="d-block text-break"
              onClick={event => event.stopPropagation()}>
              {postUrl}<i className="bi bi-box-arrow-up-right ms-1" aria-hidden="true"/>
            </a>
          ) : <span className="d-block text-muted">링크 정보 없음</span>}
        </div>
        {actions && <div className="sns-post-item__actions">{actions}</div>}
      </div>
      {postUrl && <SnsPostEmbed url={postUrl}/>}
    </StoreActivityCard>
  );
};

export default SnsPostItem;
