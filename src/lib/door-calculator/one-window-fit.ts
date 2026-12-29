/** Порог ширины экрана: шаги 1–2 в одно окно без прокрутки страницы (кабинет). */
export const DOOR_CALC_ONE_WINDOW_MIN_VIEWPORT_WIDTH = 1146;

export const DOOR_CALC_FIT_MIN_HEIGHT = 420;
export const DOOR_CALC_FIT_MAX_HEIGHT = 760;
export const DOOR_CALC_FIT_GAP = 12;

/** Нижний отступ `.page` при активном is-fit (совпадает с door-wizard.css). */
export const DOOR_CALC_ONE_WINDOW_PAGE_PAD_BOTTOM = 12;

function readPaddingBottom(el: HTMLElement): number {
  const inline = parseFloat(el.style.getPropertyValue('padding-bottom'));
  if (Number.isFinite(inline) && inline > 0) return inline;
  return parseFloat(getComputedStyle(el).paddingBottom) || 0;
}

/** @param anchorTopPx верх контейнера мастера в окне (getBoundingClientRect().top при scrollY=0) */
export function measureDoorCalcOneWindowFitHeight(
  anchorTopPx: number,
  reserveBottomPx = 0,
): number {
  if (typeof window === 'undefined') return 0;
  if (window.innerWidth < DOOR_CALC_ONE_WINDOW_MIN_VIEWPORT_WIDTH) return 0;
  const gap = DOOR_CALC_FIT_GAP;
  const h = Math.floor(
    window.innerHeight - anchorTopPx - reserveBottomPx - gap,
  );
  if (h < DOOR_CALC_FIT_MIN_HEIGHT) return 0;
  return Math.min(h, DOOR_CALC_FIT_MAX_HEIGHT);
}

/**
 * Расстояние от низа host до низа документа (подвал кабинета, padding main).
 * Host на время замера схлопывают (height≈0, overflow:hidden), иначе геометрия завышена.
 */
export function measureDoorCalcReserveBelowHost(host: HTMLElement): number {
  const main = host.closest('main');
  const column = main?.parentElement;
  const footer = column?.querySelector('footer');

  const mainPadBottom = main ? readPaddingBottom(main) : 0;
  const pagePadBottom =
    window.innerWidth >= DOOR_CALC_ONE_WINDOW_MIN_VIEWPORT_WIDTH
      ? DOOR_CALC_ONE_WINDOW_PAGE_PAD_BOTTOM
      : (() => {
          const page = host.closest('.page');
          return page instanceof HTMLElement ? readPaddingBottom(page) : 0;
        })();

  let structural = mainPadBottom + pagePadBottom;
  if (footer instanceof HTMLElement) {
    const fStyle = getComputedStyle(footer);
    const footerBlock =
      footer.offsetHeight +
      (parseFloat(fStyle.marginTop) || 0) +
      (parseFloat(fStyle.marginBottom) || 0);
    structural += footerBlock;
  }

  if (footer instanceof HTMLElement) {
    const tail =
      footer.getBoundingClientRect().bottom - host.getBoundingClientRect().bottom;
    if (Number.isFinite(tail) && tail > 0 && tail < 400) {
      return Math.max(tail, structural);
    }
  }

  return structural;
}

/** Схлопывает host на замер top/tail, затем восстанавливает inline-стили. */
export function withDoorCalcHostCollapsedForMeasure<T>(
  host: HTMLElement,
  fn: () => T,
): T {
  const prevHeight = host.style.height;
  const prevMinH = host.style.minHeight;
  const prevOverflow = host.style.overflow;
  host.style.height = '0px';
  host.style.minHeight = '0';
  host.style.overflow = 'hidden';
  void host.offsetHeight;
  try {
    return fn();
  } finally {
    host.style.height = prevHeight;
    host.style.minHeight = prevMinH;
    host.style.overflow = prevOverflow;
  }
}

/** Уменьшает высоту, если после установки документ всё ещё выше окна (scrollY=0). */
export function correctDoorCalcOneWindowFitHeight(
  host: HTMLElement,
  proposedH: number,
): number {
  if (typeof document === 'undefined' || proposedH <= 0) return 0;
  const prevHeight = host.style.height;
  const prevFit = host.style.getPropertyValue('--fit');
  host.style.height = `${proposedH}px`;
  host.style.setProperty('--fit', `${proposedH}px`);
  void document.documentElement.offsetHeight;
  const overflow = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  host.style.height = prevHeight;
  if (prevFit) host.style.setProperty('--fit', prevFit);
  else host.style.removeProperty('--fit');
  if (!overflow) return proposedH;
  return Math.max(DOOR_CALC_FIT_MIN_HEIGHT, proposedH - overflow);
}