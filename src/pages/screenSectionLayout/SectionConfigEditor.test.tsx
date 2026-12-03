import React from 'react';
import {fireEvent, render, screen, within} from '@testing-library/react';
import {expect, it, vi} from 'vitest';
import enumApi from '@/api/enumApi';
import SectionConfigEditor from './SectionConfigEditor';

vi.mock('@/api/enumApi', () => ({default: {getEnum: vi.fn()}}));

it('적용 캐러셀은 서버 enum의 표시명으로 보여주고 선택한 키와 기존 값을 저장한다', async () => {
  vi.mocked(enumApi.getEnum).mockResolvedValue({
    ok: true,
    data: {
      HomeCurationCarouselType: [{key: 'NEW_CAROUSEL', description: '서버의 새 캐러셀'}],
    },
  });
  const onChange = vi.fn();
  const props = {
    sectionKey: 'curation',
    sectionType: 'HOME_CURATION',
    label: '홈 큐레이션',
    config: {type: 'HOME_CURATION', cardAdvertisementCarouselIds: ['LEGACY_CAROUSEL']},
    editable: true,
    onChange,
  };
  const {rerender} = render(<SectionConfigEditor {...props}/>);

  const group = () => within(screen.getByRole('group', {name: '자체 광고 적용 캐러셀'}));
  await screen.findAllByRole('button', {name: /서버의 새 캐러셀/});
  const option = group().getByRole('button', {name: '서버의 새 캐러셀'});
  expect(screen.queryByRole('button', {name: /최근 인기 간식/})).not.toBeInTheDocument();
  expect(group().getByRole('button', {name: 'LEGACY_CAROUSEL'})).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(option);
  expect(onChange).toHaveBeenCalledWith({
    ...props.config,
    cardAdvertisementCarouselIds: ['LEGACY_CAROUSEL', 'NEW_CAROUSEL'],
  });
  expect(enumApi.getEnum).toHaveBeenCalledTimes(1);

  rerender(<SectionConfigEditor {...props} editable={false}/>);
  expect(group().getByRole('button', {name: '서버의 새 캐러셀'})).toBeDisabled();
});

it('필터 바를 맨 위나 맨 아래로 한 번에 옮긴다', () => {
  const onChange = vi.fn();
  const config = {type: 'HOME_FILTER', bars: ['CATEGORY', 'EVENT', 'OPEN_STATUS']};
  render(<SectionConfigEditor
    sectionKey="filter"
    sectionType="HOME_FILTER"
    label="필터"
    config={config}
    editable
    onChange={onChange}
  />);

  expect(screen.getByRole('button', {name: 'CATEGORY 맨 위로 이동'})).toBeDisabled();
  expect(screen.getByRole('button', {name: 'OPEN_STATUS 맨 아래로 이동'})).toBeDisabled();
  fireEvent.click(screen.getByRole('button', {name: 'EVENT 맨 위로 이동'}));
  expect(onChange).toHaveBeenLastCalledWith({...config, bars: ['EVENT', 'CATEGORY', 'OPEN_STATUS']});
  fireEvent.click(screen.getByRole('button', {name: 'EVENT 맨 아래로 이동'}));
  expect(onChange).toHaveBeenLastCalledWith({...config, bars: ['CATEGORY', 'OPEN_STATUS', 'EVENT']});
});
