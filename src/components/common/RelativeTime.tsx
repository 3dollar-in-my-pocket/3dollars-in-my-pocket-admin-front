import {formatDateTime, formatRelativeTime} from '@/utils/dateUtils';

interface RelativeTimeProps {
  date: string | null | undefined;
  /** 값이 없을 때 표시할 문구 */
  fallback?: string;
  className?: string;
}

/**
 * 지나간 시점을 "N분 전 / N시간 전 / N일 전 / YYYY-MM-DD"로 표시합니다.
 * 마우스를 올리면 정확한 일시(YYYY-MM-DD HH:mm)를 보여줍니다.
 */
const RelativeTime = ({date, fallback = '-', className}: RelativeTimeProps) => {
  const text = formatRelativeTime(date);
  if (!date || text === '-') return <>{fallback}</>;

  return (
    <time dateTime={date} title={formatDateTime(date)} className={className}>
      {text}
    </time>
  );
};

export default RelativeTime;
