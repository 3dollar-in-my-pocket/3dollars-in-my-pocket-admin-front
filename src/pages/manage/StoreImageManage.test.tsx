import {render, screen, waitFor} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import {MemoryRouter} from 'react-router';
import storeImageApi from '@/api/storeImageApi';
import StoreImageManage from './StoreImageManage';

vi.mock('@/hooks/useConfirm', () => ({default: () => vi.fn(), useConfirm: () => vi.fn()}));
vi.mock('@/api/storeImageApi', () => ({default: {getAllStoreImages: vi.fn(), deleteStoreImage: vi.fn()}}));

class NoopIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as any).IntersectionObserver = NoopIntersectionObserver;

const store = {
  storeId: 10, name: '붕어빵 가게', status: 'ACTIVE', storeType: 'USER_STORE', activitiesStatus: 'NO_RECENT_ACTIVITY',
  rating: 4, categories: [] as any[], labels: [] as any[], address: {fullAddress: '서울'}
};
const image = (imageId: number, userId: number, name: string) => ({
  imageId, url: `https://x/${imageId}.jpg`, status: 'ACTIVE', store,
  writer: {userId, name}, createdAt: '2026-01-01T00:00:00'
});

describe('가게 활동 관리 > 이미지', () => {
  it('같은 유저가 같은 가게에 연속으로 올린 이미지만 한 카드로 묶는다', async () => {
    vi.mocked(storeImageApi.getAllStoreImages).mockResolvedValue({
      ok: true,
      data: {
        contents: [image(1, 100, '유저A'), image(2, 100, '유저A'), image(3, 200, '유저B')],
        cursor: {hasMore: false}
      }
    } as any);

    render(<MemoryRouter><StoreImageManage/></MemoryRouter>);

    await waitFor(() => expect(screen.getAllByText('붕어빵 가게')).toHaveLength(2));
    // 유저A 묶음: 이미지 2장이 타일로 나열되고 하단에 장수를 표시
    expect(screen.getByAltText('가게 이미지 1')).toBeInTheDocument();
    expect(screen.getByAltText('가게 이미지 2')).toBeInTheDocument();
    expect(screen.getByText(/· 2장/)).toBeInTheDocument();
    // 유저B: 단일 이미지 카드
    expect(screen.getByText('유저B')).toBeInTheDocument();
    expect(screen.getAllByRole('button', {name: /이미지 \d+ 선택/})).toHaveLength(3);
  });
});
