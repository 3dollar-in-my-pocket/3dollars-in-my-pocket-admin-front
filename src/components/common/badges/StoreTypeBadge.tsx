import React from 'react';
import {getStoreTypeBadgeClass, getStoreTypeIcon} from '@/utils/display/storeDisplay';
import {STORE_TYPE, StoreType} from '@/types/store';

export type BadgeSize = 'sm' | 'md' | 'lg';

interface StoreTypeBadgeProps {
  storeType?: StoreType | string | null;
  /** sm: 목록/카드, md: 기본, lg: 상세 화면 */
  size?: BadgeSize;
  /** 테두리 표시 (상세 화면용) */
  bordered?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const SIZE_CLASS: Record<BadgeSize, string> = {
  sm: 'store-type-badge--sm',
  md: 'px-3 py-1',
  lg: 'px-3 py-2'
};

/**
 * 가게 유형 배지. 사장님 가게만 "사장님 직영점"으로 표시하고, 유저 제보 가게는 표시하지 않습니다.
 */
const StoreTypeBadge = ({
                          storeType,
                          size = 'sm',
                          bordered = false,
                          className = '',
                          style
                        }: StoreTypeBadgeProps) => {
  if (storeType !== STORE_TYPE.BOSS_STORE) return null;

  const type = storeType as StoreType;

  return (
    <span
      className={`badge store-type-badge ${getStoreTypeBadgeClass(type)} text-white rounded-pill ${SIZE_CLASS[size]}${bordered ? ' border' : ''}${className ? ' ' + className : ''}`}
      style={style}
    >
      <i className={`bi ${getStoreTypeIcon(type)} me-1`}></i>
      사장님 직영점
    </span>
  );
};

export default StoreTypeBadge;
