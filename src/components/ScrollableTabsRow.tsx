import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ScrollableTabsRowProps {
  children: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
  accentColor?: 'emerald' | 'amber' | 'sky' | 'purple';
  showArrows?: boolean;
}

export const ScrollableTabsRow: React.FC<ScrollableTabsRowProps> = ({
  children,
  className = '',
  wrapperClassName = '',
  accentColor = 'emerald',
  showArrows = true,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft > 4 && el.scrollLeft < maxScrollLeft - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;

    const handleScroll = () => checkScroll();
    el.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', checkScroll);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => checkScroll());
      ro.observe(el);
    }

    const timer = setTimeout(checkScroll, 120);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', checkScroll);
      if (ro) ro.disconnect();
    };
  }, [checkScroll, children]);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  };

  const hoverAccent =
    accentColor === 'amber'
      ? 'hover:border-amber-500/60 hover:text-amber-300'
      : accentColor === 'sky'
        ? 'hover:border-sky-500/60 hover:text-sky-300'
        : accentColor === 'purple'
          ? 'hover:border-purple-500/60 hover:text-purple-300'
          : 'hover:border-emerald-500/60 hover:text-emerald-300';

  const hasOverflow = canScrollLeft || canScrollRight;

  return (
    <div className={`relative flex items-center gap-1.5 min-w-0 w-full ${wrapperClassName}`}>
      {showArrows && hasOverflow && (
        <button
          type="button"
          onClick={() => scrollByAmount('left')}
          disabled={!canScrollLeft}
          aria-label="Défiler les onglets vers la gauche"
          title="Défiler vers la gauche"
          className={`shrink-0 h-9 w-8 rounded-xl border border-slate-700/80 bg-slate-900/95 text-slate-300 flex items-center justify-center transition-all shadow-sm ${
            canScrollLeft
              ? `${hoverAccent} active:scale-95 cursor-pointer`
              : 'opacity-35 cursor-not-allowed'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      <div
        ref={scrollRef}
        onWheel={handleWheel}
        className={`flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto tab-scrollbar touch-scroll pb-2 pt-0.5 ${className}`}
      >
        {children}
      </div>

      {showArrows && hasOverflow && (
        <button
          type="button"
          onClick={() => scrollByAmount('right')}
          disabled={!canScrollRight}
          aria-label="Défiler les onglets vers la droite"
          title="Défiler vers la droite"
          className={`shrink-0 h-9 w-8 rounded-xl border border-slate-700/80 bg-slate-900/95 text-slate-300 flex items-center justify-center transition-all shadow-sm ${
            canScrollRight
              ? `${hoverAccent} active:scale-95 cursor-pointer`
              : 'opacity-35 cursor-not-allowed'
          }`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
