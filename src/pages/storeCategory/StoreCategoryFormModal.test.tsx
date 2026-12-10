import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import storeCategoryApi from '@/api/storeCategoryApi';
import {StoreCategory} from '@/types/storeCategory';
import StoreCategoryFormModal from './StoreCategoryFormModal';

vi.mock('@/api/storeCategoryApi', () => ({
  default: {createStoreCategory: vi.fn(), updateStoreCategory: vi.fn(), getAllStoreCategories: vi.fn()}
}));
vi.mock('@/hooks/useEnumOptions', () => ({default: () => ({options: [{value: 'SNACKS', label: '간식'}]})}));
vi.mock('@/hooks/useImageUpload', () => ({default: () => ({handleFileChange: vi.fn(), uploadingField: null as string | null})}));

const category = (categoryId: string, name: string, mergedCategoryType: string | null = null): StoreCategory => ({
  categoryId, mergedCategoryType, name, description: `${name} 설명`,
  imageUrl: 'https://x/a.png', disableImageUrl: 'https://x/b.png',
  defaultMarkerImageFocusedUrl: 'https://x/1.png', defaultMarkerImageUnfocusedUrl: 'https://x/2.png',
  recentlyActivityMarkerImageFocusedUrl: 'https://x/3.png', recentlyActivityMarkerImageUnfocusedUrl: 'https://x/4.png',
  hasIssuableCouponMarkerImageFocusedUrl: 'https://x/5.png', hasIssuableCouponMarkerImageUnfocusedUrl: 'https://x/6.png',
  verifiedStoreMarkerImageFocusedUrl: 'https://x/7.png', verifiedStoreMarkerImageUnfocusedUrl: 'https://x/8.png',
  classification: {type: 'SNACKS', description: '간식', priority: 2}, isNew: false, displayOrder: null, metaType: 'DEFAULT',
});

const categories = [
  category('EOMUK', '어묵', 'KOREAN_FAST_FOOD'),
  category('KOREAN_FAST_FOOD', '분식'),
  category('BUNGEOPPANG', '붕어빵'),
  category('TTEOKBOKKI', '떡볶이'),
];

const renderModal = (target: StoreCategory | null, onRefresh = vi.fn()) => render(
  <StoreCategoryFormModal show category={target} categories={categories}
                          onHide={vi.fn()} onSuccess={vi.fn()} onRefresh={onRefresh}/>
);

const optionValues = (select: HTMLSelectElement) => Array.from(select.options).map((option) => option.value);
const getMergeSelect = () => screen.getAllByRole('combobox')
  .find((element) => optionValues(element as HTMLSelectElement).includes('')) as HTMLSelectElement;

describe('가게 카테고리 폼 > 통합', () => {
  it('통합 대상 후보에서 자기 자신과 이미 통합된 카테고리를 제외한다', () => {
    renderModal(categories[3]);
    expect(optionValues(getMergeSelect())).toEqual(['', 'KOREAN_FAST_FOOD', 'BUNGEOPPANG']);
  });

  it('다른 카테고리의 통합 대상이면 통합 선택을 막는다', () => {
    renderModal(categories[1]);
    expect(getMergeSelect()).toBeDisabled();
    expect(screen.getByText(/어묵 카테고리가 이 카테고리로 통합되어/)).toBeInTheDocument();
  });

  it('통합 해제는 mergedCategoryType: null만 PATCH로 보낸다', async () => {
    vi.mocked(storeCategoryApi.updateStoreCategory).mockResolvedValue({ok: true, data: categories[0]} as any);
    renderModal(categories[0]);
    fireEvent.change(getMergeSelect(), {target: {value: ''}});
    fireEvent.click(screen.getByRole('button', {name: '수정'}));
    await waitFor(() => expect(storeCategoryApi.updateStoreCategory)
      .toHaveBeenCalledWith('EOMUK', {mergedCategoryType: null}));
  });

  it('통합 규칙 위반 응답이면 통합 대상 필드에 서버 메시지를 표시한다', async () => {
    vi.mocked(storeCategoryApi.updateStoreCategory).mockResolvedValue({
      ok: false, data: null, error: 'invalid_store_food_category_merge', message: '통합할 수 없는 가게 음식 카테고리예요'
    } as any);
    renderModal(categories[3]);
    fireEvent.change(getMergeSelect(), {target: {value: 'BUNGEOPPANG'}});
    fireEvent.click(screen.getByRole('button', {name: '수정'}));
    expect(await screen.findByText('통합할 수 없는 가게 음식 카테고리예요')).toBeInTheDocument();
  });

  it('대상 카테고리가 없다는 응답이면 목록을 다시 조회한다', async () => {
    vi.mocked(storeCategoryApi.updateStoreCategory).mockResolvedValue({
      ok: false, data: null, error: 'not_exists_store_food_category'
    } as any);
    const onRefresh = vi.fn();
    renderModal(categories[3], onRefresh);
    fireEvent.change(getMergeSelect(), {target: {value: 'BUNGEOPPANG'}});
    fireEvent.click(screen.getByRole('button', {name: '수정'}));
    await waitFor(() => expect(onRefresh).toHaveBeenCalled());
  });
});

describe('가게 카테고리 폼 > 등록 키 검증', () => {
  it.each([['1ABC'], ['A-B'], ['A'.repeat(31)]])('형식에 맞지 않는 키(%s)는 등록하지 않는다', async (key) => {
    renderModal(null);
    const keyInput = screen.getByPlaceholderText('예: CHURROS');
    fireEvent.change(keyInput, {target: {value: key}});
    fireEvent.click(screen.getByRole('button', {name: '등록'}));
    expect(await screen.findByText(/영문 대문자로 시작하고/)).toBeInTheDocument();
    expect(storeCategoryApi.createStoreCategory).not.toHaveBeenCalled();
  });

  it('이미 등록된 키는 등록하지 않는다', async () => {
    renderModal(null);
    fireEvent.change(screen.getByPlaceholderText('예: CHURROS'), {target: {value: 'eomuk'}});
    fireEvent.click(screen.getByRole('button', {name: '등록'}));
    expect(await screen.findByText('이미 등록된 카테고리 키입니다.')).toBeInTheDocument();
  });
});
