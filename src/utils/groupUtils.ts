export interface ConsecutiveGroup<T, K> {
  key: K;
  /** 묶인 항목과 원래 목록에서의 위치 (Shift 범위 선택 등에 사용) */
  entries: { item: T; index: number }[];
}

/**
 * 목록 순서를 유지하면서, 연속으로 같은 키를 가진 항목끼리 묶습니다.
 * 떨어져 있는 같은 키는 별도 그룹이 됩니다. (예: A A B A → [A A] [B] [A])
 */
export const groupConsecutive = <T, K>(items: T[], getKey: (item: T) => K): ConsecutiveGroup<T, K>[] => {
  const groups: ConsecutiveGroup<T, K>[] = [];
  items.forEach((item, index) => {
    const key = getKey(item);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.entries.push({item, index});
    } else {
      groups.push({key, entries: [{item, index}]});
    }
  });
  return groups;
};
