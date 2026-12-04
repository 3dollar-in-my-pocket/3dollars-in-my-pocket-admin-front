import React, {createContext, useCallback, useContext, useState} from 'react';
import ImageViewerModal from '@/components/common/ImageViewerModal';

/**
 * 이미지 크게 보기 함수.
 * @param images 함께 넘겨 볼 이미지 URL 목록
 * @param index 처음 보여줄 이미지 위치 (기본 0)
 */
type OpenImageViewerFn = (images: string[], index?: number) => void;

const ImageViewerContext = createContext<OpenImageViewerFn | null>(null);

/**
 * 이미지 크게 보기 Provider
 *
 * 앱 최상단에 한 번만 배치하면 하위 어디서든 `useImageViewer()`로 이미지를 전체 화면으로 띄울 수 있습니다.
 * `ImageStrip` 안의 이미지는 클릭하면 자동으로 열립니다.
 */
export const ImageViewerProvider: React.FC<{ children: React.ReactNode }> = ({children}) => {
  const [state, setState] = useState<{ images: string[]; index: number } | null>(null);

  const open = useCallback<OpenImageViewerFn>((images, index = 0) => {
    const valid = images.filter(Boolean);
    if (valid.length === 0) return;
    setState({images: valid, index: Math.min(Math.max(index, 0), valid.length - 1)});
  }, []);

  return (
    <ImageViewerContext.Provider value={open}>
      {children}
      {state && (
        <ImageViewerModal images={state.images} initialIndex={state.index} onHide={() => setState(null)}/>
      )}
    </ImageViewerContext.Provider>
  );
};

/**
 * 이미지 크게 보기 훅
 *
 * ```tsx
 * const openImageViewer = useImageViewer();
 * <img src={url} onClick={() => openImageViewer(urls, index)}/>
 * ```
 */
export const useImageViewer = (): OpenImageViewerFn => {
  const open = useContext(ImageViewerContext);
  // Provider 밖(단독 렌더링 테스트 등)에서는 원본을 새 창으로 엽니다.
  return open ?? openInNewTab;
};

const openInNewTab: OpenImageViewerFn = (images, index = 0) => {
  const url = images[index];
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
};
