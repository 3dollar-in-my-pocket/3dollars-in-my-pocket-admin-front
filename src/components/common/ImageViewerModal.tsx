import {useEffect, useState} from 'react';
import {Modal} from 'react-bootstrap';

interface ImageViewerModalProps {
  images: string[];
  initialIndex: number;
  onHide: () => void;
}

/**
 * 이미지 전체 화면 보기.
 * ←/→ 키 또는 좌우 버튼으로 넘기고, ESC·닫기 버튼·배경 클릭으로 닫습니다.
 * 다른 모달 위에서도 열리도록 z-index를 한 단계 높여 둡니다(.image-viewer).
 */
const ImageViewerModal = ({images, initialIndex, onHide}: ImageViewerModalProps) => {
  const [index, setIndex] = useState(initialIndex);
  const total = images.length;
  const hasMultiple = total > 1;

  useEffect(() => setIndex(initialIndex), [initialIndex, images]);

  const move = (delta: number) => setIndex(prev => (prev + delta + total) % total);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!hasMultiple) return;
    if (e.key === 'ArrowLeft') move(-1);
    if (e.key === 'ArrowRight') move(1);
  };

  const src = images[index];

  return (
    <Modal
      show
      fullscreen
      onHide={onHide}
      onKeyDown={handleKeyDown}
      className="image-viewer"
      backdropClassName="image-viewer__backdrop"
      contentClassName="image-viewer__content"
      aria-label="이미지 크게 보기"
    >
      <div className="image-viewer__toolbar">
        {hasMultiple && <span className="image-viewer__counter">{index + 1} / {total}</span>}
        <a href={src} target="_blank" rel="noopener noreferrer" className="image-viewer__action" title="새 창에서 원본 보기">
          <i className="bi bi-box-arrow-up-right"/>
          <span className="visually-hidden">새 창에서 원본 보기</span>
        </a>
        <button type="button" className="image-viewer__action" onClick={onHide} aria-label="닫기">
          <i className="bi bi-x-lg"/>
        </button>
      </div>

      {/* 이미지 바깥(배경) 클릭 시 닫기 */}
      <div className="image-viewer__stage" onClick={e => e.target === e.currentTarget && onHide()}>
        <img key={src} src={src} alt={`이미지 ${index + 1} / ${total}`} className="image-viewer__image"/>
      </div>

      {hasMultiple && (
        <>
          <button type="button" className="image-viewer__nav image-viewer__nav--prev" onClick={() => move(-1)}
                  aria-label="이전 이미지">
            <i className="bi bi-chevron-left"/>
          </button>
          <button type="button" className="image-viewer__nav image-viewer__nav--next" onClick={() => move(1)}
                  aria-label="다음 이미지">
            <i className="bi bi-chevron-right"/>
          </button>
        </>
      )}
    </Modal>
  );
};

export default ImageViewerModal;
