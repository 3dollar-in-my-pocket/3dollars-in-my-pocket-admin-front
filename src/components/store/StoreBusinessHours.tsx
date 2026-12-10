import {StoreAppearanceDay} from '@/types/store';
import {DAYS_OF_WEEK} from '@/utils/display/advertisementDisplay';

/**
 * 요일별 영업 시간 문자열. 한쪽만 입력된 경우 한쪽만 표시합니다.
 * endTime이 startTime보다 이르면 자정을 넘기는 야간 영업입니다.
 */
const formatHours = (startTime: string | null, endTime: string | null): string | null => {
  const start = startTime?.slice(0, 5);
  const end = endTime?.slice(0, 5);
  if (start && end) return `${start} ~ ${end < start ? '익일 ' : ''}${end}`;
  if (start) return `${start} 부터`;
  if (end) return `${end} 까지`;
  return null;
};

interface StoreBusinessHoursProps {
  appearanceDays: StoreAppearanceDay[] | null | undefined;
}

/**
 * 요일별 영업 정보.
 * 여러 가게를 나란히 비교할 수 있도록 응답과 관계없이 월~일 7줄을 고정으로 그립니다.
 */
const StoreBusinessHours = ({appearanceDays}: StoreBusinessHoursProps) => {
  const days = appearanceDays ?? [];
  if (days.length === 0) {
    return <div className="store-hours-empty"><i className="bi bi-clock me-1"/>등록된 영업 정보가 없습니다</div>;
  }
  return (
    <ul className="store-hours">
      {DAYS_OF_WEEK.map(({key, label}) => {
        const day = days.find(item => item.dayOfTheWeek === key);
        const hours = day ? formatHours(day.startTime, day.endTime) : null;
        const notes = [day?.locationDescription, day?.extra].filter(Boolean);
        return (
          <li key={key} className={`store-hours__day ${day ? '' : 'store-hours__day--off'}`}>
            <span className="store-hours__label">{label}</span>
            <div className="store-hours__content">
              <span>{day ? (hours ?? '시간 정보 없음') : '영업 안 함'}</span>
              {notes.map((note, index) => <span key={index} className="store-hours__extra">{note}</span>)}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default StoreBusinessHours;
