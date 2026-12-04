/**
 * 표준 날짜시간 포맷: YYYY-MM-DD HH:mm
 */
export const formatDateTime = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  return `${date.getFullYear()}-${(date.getMonth() + 1)
    .toString()
    .padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")} ${date
    .getHours()
    .toString()
    .padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
};

/**
 * 한국 로케일 날짜시간 포맷: YYYY년 MM월 DD일 HH:mm:ss
 */
export const formatDateTimeKo = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '없음';
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

/**
 * 한국 로케일 날짜시간 포맷 (초 제외): YYYY년 MM월 DD일 HH:mm
 */
export const formatDateTimeKoNoSec = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '없음';
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * 숫자형 날짜시간 포맷: YYYY. MM. DD. HH:mm
 */
export const formatDateTimeNumeric = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '없음';
  // 날짜와 시간을 함께 포맷하므로 toLocaleString을 사용합니다.
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * 짧은 한국 로케일 날짜시간 포맷: YYYY. MM. DD HH:mm
 */
export const formatDateTimeShortKo = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '없음';
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * 날짜만 포맷: YYYY-MM-DD
 */
export const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  return `${date.getFullYear()}-${(date.getMonth() + 1)
    .toString()
    .padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}`;
};

/**
 * 시간만 포맷: HH:mm
 */
export const formatTime = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  return `${date.getHours().toString().padStart(2, "0")}:${date
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;
};

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** 이 기간(30일)을 넘으면 상대 시간 대신 일자로 표기합니다. */
const RELATIVE_LIMIT_DAYS = 30;

/**
 * 지나간 시점을 상대 시간으로 포맷합니다.
 * - 1분 미만: 방금 전
 * - 1시간 미만: N분 전
 * - 1일 미만: N시간 전
 * - 30일 미만: N일 전
 * - 그 이상: YYYY-MM-DD
 * 미래 시각(1분 넘는 시계 오차 포함)은 상대 표기가 맞지 않으므로 YYYY-MM-DD HH:mm으로 표기합니다.
 */
export const formatRelativeTime = (
  dateStr: string | null | undefined,
  now: Date = new Date()
): string => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '-';

  const diff = now.getTime() - date.getTime();
  if (diff < -MINUTE_MS) return formatDateTime(dateStr);
  if (diff < MINUTE_MS) return '방금 전';
  if (diff < HOUR_MS) return `${Math.floor(diff / MINUTE_MS)}분 전`;
  if (diff < DAY_MS) return `${Math.floor(diff / HOUR_MS)}시간 전`;
  if (diff < RELATIVE_LIMIT_DAYS * DAY_MS) return `${Math.floor(diff / DAY_MS)}일 전`;
  return formatDate(dateStr);
};
