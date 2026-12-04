import {ACTIVITIES_STATUS, ActivitiesStatus} from '@/types/store';
import {getActivitiesStatusDisplayName} from '@/utils/display/storeDisplay';

interface StoreActivityIconProps {
  activitiesStatus?: ActivitiesStatus | null;
  className?: string;
}

/**
 * 최근 활동이 있는 가게에만 번개 아이콘을 표시합니다. (활동 없음은 표시하지 않음)
 * 마우스를 올리면 "최근 활동 있는 가게" 툴팁이 나옵니다.
 */
const StoreActivityIcon = ({activitiesStatus, className = ''}: StoreActivityIconProps) => {
  if (activitiesStatus !== ACTIVITIES_STATUS.RECENT_ACTIVITY) return null;

  const label = getActivitiesStatusDisplayName(activitiesStatus);
  return (
    <i
      className={`bi bi-lightning-charge-fill store-activity-icon${className ? ' ' + className : ''}`}
      role="img"
      title={label}
      aria-label={label}
    />
  );
};

export default StoreActivityIcon;
