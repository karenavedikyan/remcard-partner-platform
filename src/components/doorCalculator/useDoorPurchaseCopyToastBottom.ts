import { useLayoutEffect, useState } from 'react';

const TOAST_GAP_PX = 10;

/** `#bar > .bar` — видимая панель с кнопками (без обёртки #bar). */
export function queryDoorPurchaseVisibleBarPanel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('#bar > .bar');
}

export function measureDoorPurchaseCopyToastBottomPx(): number | null {
  if (typeof window === 'undefined') return null;
  const panel = queryDoorPurchaseVisibleBarPanel();
  if (!panel) return null;
  const rect = panel.getBoundingClientRect();
  if (rect.height <= 0) return null;
  return Math.max(0, window.innerHeight - rect.top + TOAST_GAP_PX);
}

export function useDoorPurchaseCopyToastBottom(active: boolean): number | null {
  const [bottomPx, setBottomPx] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (!active) {
      setBottomPx(null);
      return;
    }
    const measure = () => {
      setBottomPx(measureDoorPurchaseCopyToastBottomPx());
    };
    measure();
    const panel = queryDoorPurchaseVisibleBarPanel();
    const ro =
      typeof ResizeObserver !== 'undefined' && panel
        ? new ResizeObserver(measure)
        : null;
    ro?.observe(panel!);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [active]);

  return bottomPx;
}