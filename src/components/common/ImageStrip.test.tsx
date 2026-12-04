import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import ImageStrip from './ImageStrip';
import {ImageViewerProvider} from '@/hooks/useImageViewer';
import StoreImageTile from '@/components/store/StoreImageTile';
import {StoreImage} from '@/types/storeImage';

const renderStrip = (children: React.ReactNode, onOuterClick = vi.fn()) => {
  render(
    <ImageViewerProvider>
      <div onClick={onOuterClick}>
        <ImageStrip>{children}</ImageStrip>
      </div>
    </ImageViewerProvider>
  );
  return onOuterClick;
};

describe('ImageStrip', () => {
  it('세로 휠은 가로채지 않아 페이지 스크롤이 유지된다', () => {
    renderStrip(<img src="https://x/1.jpg" alt="a"/>);
    const strip = document.querySelector('.image-strip') as HTMLElement;

    const notPrevented = fireEvent.wheel(strip, {deltaY: 100});

    expect(notPrevented).toBe(true);
  });

  it('이미지를 클릭하면 바깥 카드 클릭 대신 크게 보기가 열리고, 같은 줄 이미지로 넘길 수 있다', () => {
    const onOuterClick = renderStrip(
      <>
        <img src="https://x/1.jpg" alt="첫째"/>
        <img src="https://x/2.jpg" alt="둘째"/>
      </>
    );

    fireEvent.click(screen.getByAltText('둘째'));

    expect(onOuterClick).not.toHaveBeenCalled();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    expect(screen.getByAltText('이미지 2 / 2')).toHaveAttribute('src', 'https://x/2.jpg');

    fireEvent.click(screen.getByRole('button', {name: '다음 이미지'}));
    expect(screen.getByAltText('이미지 1 / 2')).toHaveAttribute('src', 'https://x/1.jpg');
  });

  it('크게 보기는 닫기 버튼으로 닫힌다', () => {
    renderStrip(<img src="https://x/1.jpg" alt="첫째"/>);
    fireEvent.click(screen.getByAltText('첫째'));

    fireEvent.click(screen.getByRole('button', {name: '닫기'}));

    expect(screen.queryByRole('button', {name: '닫기'})).not.toBeInTheDocument();
  });

  it('이미지 타일은 크게 보기 대신 상세 열기 콜백을 호출한다', () => {
    const image: StoreImage = {imageId: 7, url: 'https://x/7.jpg', status: 'ACTIVE'};
    const onClick = vi.fn();
    renderStrip(<StoreImageTile image={image} onClick={onClick}/>);

    fireEvent.click(screen.getByAltText('가게 이미지 7'));

    expect(onClick).toHaveBeenCalledWith(image);
    expect(screen.queryByRole('button', {name: '닫기'})).not.toBeInTheDocument();
  });
});
