import {getStoreStatusDisplayName} from '@/utils/display/storeDisplay';
import {STORE_STATUS, StoreStatus} from '@/types/store';
import {BadgeSize} from './StoreTypeBadge';

interface StoreStatusBadgeProps {
  status?: StoreStatus | string | null;
  size?: BadgeSize;
  className?: string;
}

const SIZE_CLASS: Record<BadgeSize, string> = {
  sm: 'px-2 py-1 small',
  md: 'px-2 py-1',
  lg: 'px-3 py-2'
};

/**
 * 가게 상태 배지. 비활성(삭제·자동 삭제) 가게만 X 아이콘 배지로 표시합니다.
 */
const StoreStatusBadge = ({
                            status,
                            size = 'sm',
                            className = ''
                          }: StoreStatusBadgeProps) => {
  // 활성 가게는 라벨 없이 두고, 비활성(삭제·자동 삭제) 가게만 X 아이콘 배지로 표시합니다.
  if (!status || status === STORE_STATUS.ACTIVE) return null;

  return (
    <span
      className={`badge bg-danger-subtle text-danger-emphasis border border-danger-subtle rounded-pill ${SIZE_CLASS[size]}${className ? ' ' + className : ''}`}
    >
      <i className="bi bi-x-circle-fill me-1"/>
      {getStoreStatusDisplayName(status as StoreStatus)}
    </span>
  );
};

export default StoreStatusBadge;
