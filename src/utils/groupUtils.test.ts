import {describe, expect, it} from 'vitest';
import {groupConsecutive} from './groupUtils';

describe('groupConsecutive', () => {
  it('빈 목록은 빈 그룹을 반환한다', () => {
    expect(groupConsecutive([], (x: number) => x)).toEqual([]);
  });

  it('연속된 같은 키끼리 순서를 유지하며 묶는다', () => {
    const items = [{id: 1, s: 'A'}, {id: 2, s: 'A'}, {id: 3, s: 'B'}, {id: 4, s: 'A'}];
    const groups = groupConsecutive(items, item => item.s);

    expect(groups.map(g => g.key)).toEqual(['A', 'B', 'A']);
    expect(groups.map(g => g.entries.map(e => e.item.id))).toEqual([[1, 2], [3], [4]]);
  });

  it('원래 목록의 위치를 함께 담는다', () => {
    const groups = groupConsecutive(['a', 'a', 'b'], x => x);

    expect(groups[0].entries.map(e => e.index)).toEqual([0, 1]);
    expect(groups[1].entries.map(e => e.index)).toEqual([2]);
  });

  it('키가 없는(undefined) 항목도 연속이면 묶는다', () => {
    const groups = groupConsecutive([undefined, undefined, 1], x => x);

    expect(groups).toHaveLength(2);
    expect(groups[0].entries).toHaveLength(2);
  });
});
