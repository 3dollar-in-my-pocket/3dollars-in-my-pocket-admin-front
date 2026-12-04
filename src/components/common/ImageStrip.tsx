import {ReactNode, useCallback, useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import {useImageViewer} from '@/hooks/useImageViewer';

interface ImageStripProps {
  className?: string;
  children: ReactNode;
}

const DRAG_THRESHOLD = 5;

/**
 * 고정 크기 이미지를 한 줄로 나열하고 가로 스크롤하는 컨테이너.
 * - 좌우 화살표 버튼으로 넘기기 (넘길 내용이 있는 쪽만 표시)
 * - 세로 휠은 가로채지 않음 (페이지 스크롤·무한 스크롤 유지). 트랙패드 좌우 스와이프, Shift+휠은 기본 동작으로 가로 스크롤
 * - 마우스 드래그로 스크롤
 * - 드래그/스크롤바 조작이 바깥(클릭 가능한 카드)의 클릭으로 전파되지 않도록 차단
 * - 이미지를 클릭하면 같은 줄의 이미지들을 전체 화면으로 크게 보기
 */
const ImageStrip = ({className, children}: ImageStripProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const suppressClickRef = useRef(false);
  const openImageViewer = useImageViewer();

  const [canScroll, setCanScroll] = useState({prev: false, next: false});

  const updateCanScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const next = {prev: el.scrollLeft > 1, next: el.scrollLeft < maxScroll - 1};
    setCanScroll(prev => (prev.prev === next.prev && prev.next === next.next ? prev : next));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    updateCanScroll();
    // 크기 변화(창 크기, 이미지 추가)에 따라 화살표 표시를 갱신합니다.
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateCanScroll) : null;
    observer?.observe(el);
    Array.from(el.children).forEach(child => observer?.observe(child));
    return () => observer?.disconnect();
  }, [children, updateCanScroll]);

  const scrollByPage = (direction: -1 | 1) => (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = ref.current;
    if (!el) return;
    el.scrollBy({left: direction * el.clientWidth * 0.8, behavior: 'smooth'});
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    suppressClickRef.current = false;

    // 스크롤바 영역 클릭은 카드 클릭으로 처리하지 않음
    const rect = el.getBoundingClientRect();
    if (e.clientY - rect.top > el.clientHeight) {
      suppressClickRef.current = true;
      return;
    }
    if (e.pointerType !== 'mouse' || e.button !== 0) return;

    const startX = e.clientX;
    const startScroll = el.scrollLeft;
    let dragging = false;

    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (!dragging && Math.abs(dx) > DRAG_THRESHOLD) {
        dragging = true;
        suppressClickRef.current = true;
        el.classList.add('image-strip--dragging');
      }
      if (dragging) el.scrollLeft = startScroll - dx;
    };
    const handleUp = () => {
      el.classList.remove('image-strip--dragging');
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleClickCapture = (e: React.MouseEvent) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    const el = ref.current;
    const clicked = (e.target as HTMLElement).closest('img');
    if (!el || !clicked || !el.contains(clicked)) return;

    e.preventDefault();
    e.stopPropagation();
    const imgs = Array.from(el.querySelectorAll('img'));
    openImageViewer(imgs.map(img => img.getAttribute('src') || ''), imgs.indexOf(clicked));
  };

  return (
    <div className="image-strip-wrap">
      <div
        ref={ref}
        className={clsx('image-strip', className)}
        onScroll={updateCanScroll}
        onPointerDown={handlePointerDown}
        onClickCapture={handleClickCapture}
        onClick={handleClick}
        onDragStart={(e) => e.preventDefault()}
      >
        {children}
      </div>
      {canScroll.prev && (
        <button type="button" className="image-strip__nav image-strip__nav--prev" aria-label="이전 항목 보기"
                onClick={scrollByPage(-1)}>
          <i className="bi bi-chevron-left"/>
        </button>
      )}
      {canScroll.next && (
        <button type="button" className="image-strip__nav image-strip__nav--next" aria-label="다음 항목 보기"
                onClick={scrollByPage(1)}>
          <i className="bi bi-chevron-right"/>
        </button>
      )}
    </div>
  );
};

export default ImageStrip;
