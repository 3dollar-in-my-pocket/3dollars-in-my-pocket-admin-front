import {ReactNode, useEffect, useRef} from 'react';
import clsx from 'clsx';

interface ImageStripProps {
  className?: string;
  children: ReactNode;
}

const DRAG_THRESHOLD = 5;

/**
 * 고정 크기 이미지를 한 줄로 나열하고 가로 스크롤하는 컨테이너.
 * - 마우스 휠(세로)을 가로 스크롤로 변환 (끝에 도달하면 페이지 스크롤로 넘김)
 * - 마우스 드래그로 스크롤
 * - 드래그/스크롤바 조작이 바깥(클릭 가능한 카드)의 클릭으로 전파되지 않도록 차단
 */
const ImageStrip = ({className, children}: ImageStripProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = el.scrollLeft >= maxScroll - 1 && e.deltaY > 0;
      if (atStart || atEnd) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };

    // React onWheel은 passive라 preventDefault 불가 → 직접 등록
    el.addEventListener('wheel', handleWheel, {passive: false});
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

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

  return (
    <div
      ref={ref}
      className={clsx('image-strip', className)}
      onPointerDown={handlePointerDown}
      onClickCapture={handleClickCapture}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
    </div>
  );
};

export default ImageStrip;
