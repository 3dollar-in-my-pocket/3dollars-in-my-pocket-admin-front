import React, {ReactNode} from 'react';
import clsx from 'clsx';
import {StoreImage} from '@/types/storeImage';

const FALLBACK_IMAGE = '/placeholder-image.png';

interface StoreImageTileProps {
  image: StoreImage;
  /** 타일 클릭 (이미지 상세 열기) */
  onClick: (image: StoreImage) => void;
  /** 선택 기능을 쓰는 화면에서만 전달합니다. */
  selected?: boolean;
  onToggleSelect?: (event: React.MouseEvent) => void;
  /** 이미지 아래 메타 (등록자, 등록 시각 등) */
  meta?: ReactNode;
}

/**
 * 가게 이미지 한 장. ImageStrip 안에 나열해 같은 가게의 이미지를 가로로 보여줍니다.
 * 삭제(INACTIVE)된 이미지는 라벨 대신 흐리게 표시합니다.
 */
const StoreImageTile = ({image, onClick, selected = false, onToggleSelect, meta}: StoreImageTileProps) => {
  const isDeleted = image.status !== 'ACTIVE';

  const open = (e: React.SyntheticEvent) => {
    // ImageStrip의 "크게 보기" 대신 이미지 상세(삭제 등 작업)를 엽니다.
    e.stopPropagation();
    onClick(image);
  };

  return (
    <div
      className={clsx('image-tile', isDeleted && 'image-tile--deleted', selected && 'image-tile--selected')}
      role="button"
      tabIndex={0}
      title={isDeleted ? '삭제된 이미지' : undefined}
      aria-label={`이미지 ${image.imageId}${isDeleted ? ' (삭제됨)' : ''} 상세 보기`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          open(e);
        }
      }}
    >
      <div className="image-tile__media">
        <img
          src={image.url}
          alt={`가게 이미지 ${image.imageId}`}
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
          }}
        />
        <span className="image-tile__id">ID {image.imageId}</span>
        {onToggleSelect && (
          <button
            type="button"
            className={`btn btn-sm image-tile__select ${selected ? 'btn-primary' : 'btn-light'}`}
            aria-pressed={selected}
            aria-label={`이미지 ${image.imageId} ${selected ? '선택 해제' : '선택'}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect(e);
            }}
          >
            <i className={`bi ${selected ? 'bi-check-square-fill' : 'bi-square'}`}/>
          </button>
        )}
      </div>
      {meta && <div className="image-tile__meta">{meta}</div>}
    </div>
  );
};

export default StoreImageTile;
