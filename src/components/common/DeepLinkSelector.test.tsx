import React, {useState} from 'react';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import applicationApi from '@/api/applicationApi';
import enumApi from '@/api/enumApi';
import DeepLinkSelector from './DeepLinkSelector';

vi.mock('@/api/applicationApi', () => ({default: {getSchemes: vi.fn()}}));
vi.mock('@/api/enumApi', () => ({default: {getEnum: vi.fn()}}));

beforeEach(() => {
  vi.mocked(enumApi.getEnum).mockResolvedValue({
    ok: true,
    data: {StoreType: [{key: 'USER_STORE', description: '유저 가게'}, {key: 'BOSS_STORE', description: '사장님 가게'}]}
  } as any);
  vi.mocked(applicationApi.getSchemes).mockResolvedValue({
    ok: true,
    data: {contents: [{path: '/home', description: '홈'}, {
      path: '/store/{{storeId}}/{{storeType}}', description: '가게 상세'
    }, {path: '/browser?url={{$URL}}', description: '인앱 브라우저'}]}
  });
});

describe('DeepLinkSelector', () => {
  it('딥링크에 삽입하는 URL을 하나의 파라미터 값으로 인코딩한다', async () => {
    const onChange = vi.fn();
    render(<DeepLinkSelector value="" onChange={onChange}/>);
    await screen.findByRole('option', {name: '인앱 브라우저'});

    fireEvent.change(screen.getByRole('combobox'), {target: {value: '/browser?url={{url}}'}});
    fireEvent.change(screen.getByLabelText('대상 URL'), {
      target: {value: 'https://example.com/path?q=a%20b&x=1#top'}
    });

    expect(onChange).toHaveBeenLastCalledWith(
      '/browser?url=https%3A%2F%2Fexample.com%2Fpath%3Fq%3Da%2520b%26x%3D1%23top'
    );
  });

  it('인앱 브라우저와 앱 경로를 제공한다', async () => {
    render(<DeepLinkSelector value="" onChange={vi.fn()}/>);

    expect(screen.queryByRole('option', {name: '외부 브라우저'})).not.toBeInTheDocument();
    expect(screen.getByRole('option', {name: '인앱 브라우저'})).toBeInTheDocument();
    expect(await screen.findByRole('option', {name: '홈'})).toBeInTheDocument();
  });

  it('저장된 인앱 브라우저 링크를 원래 URL로 복원한다', () => {
    const onChange = vi.fn();
    const url = 'https://example.com/?a=1&b=2#top';
    render(<DeepLinkSelector value={`/browser?url=${encodeURIComponent(url)}`} onChange={onChange}/>);

    expect(screen.getByLabelText('대상 URL')).toHaveValue(url);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('저장된 딥링크를 지우지 않고 편집 가능한 입력란으로 복원한다', async () => {
    const onChange = vi.fn();
    render(<DeepLinkSelector value="/store/123/USER_STORE" onChange={onChange}/>);

    await screen.findByRole('option', {name: '홈'});
    expect(screen.getByRole('combobox')).toHaveValue('custom');
    expect(screen.getByRole('textbox')).toHaveValue('/store/123/USER_STORE');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('외부에서 다른 광고 주소가 전달되면 해당 주소를 복원한다', async () => {
    const onChange = vi.fn();
    const {rerender} = render(<DeepLinkSelector value="" onChange={onChange}/>);
    await screen.findByRole('option', {name: '홈'});

    rerender(<DeepLinkSelector value="/event/456" onChange={onChange}/>);
    expect(screen.getByRole('textbox')).toHaveValue('/event/456');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('경로 선택 후 여러 파라미터를 입력해도 선택 상태를 유지한다', async () => {
    const onChange = vi.fn();
    const Form = () => {
      const [value, setValue] = useState('/home');
      return <DeepLinkSelector value={value} onChange={next => { onChange(next); setValue(next); }}/>;
    };
    render(<Form/>);
    await screen.findByRole('option', {name: '가게 상세'});

    fireEvent.change(screen.getByRole('combobox'), {target: {value: '/store/{{storeId}}/{{storeType}}'}});
    fireEvent.change(screen.getByPlaceholderText('storeId 값을 입력하세요'), {target: {value: '123'}});
    fireEvent.change(screen.getAllByRole('combobox')[1], {target: {value: 'USER_STORE'}});

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith('/store/123/USER_STORE'));
    expect(screen.getAllByRole('combobox')[0]).toHaveValue('/store/{{storeId}}/{{storeType}}');
    expect(screen.getByPlaceholderText('storeId 값을 입력하세요')).toHaveValue('123');
  });
});
