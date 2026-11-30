/* RemCard — вид списка товаров (п. 15, прототип).
   1. Размер карточек: один переключатель «Крупнее / Мельче» для общего каталога и страницы продавца.
      «Крупнее» (по умолчанию): 4 в ряд на компьютере, 3 на планшете, 2 на телефоне.
      «Мельче»: 5 в ряд (6 от 1440 px), 4 на планшете, 3 на телефоне.
   2. Режим «На весь экран»: шапка сайта, поиск, разделы и боковая панель фильтров скрыты, сверху остаётся одна
      закреплённая строка (фильтры, сортировка, размер карточек, «Свернуть»), список занимает всю ширину окна.
      «Крупнее»: 5 в ряд (6 от 1440 px), 4 на планшете, 2 на телефоне. «Мельче»: 7 (8 от 1440 px), 5 и 3.
      Выход: кнопка «Свернуть» или Esc.
   Выбор общий для обоих экранов и хранится в памяти вкладки: сохраняется, когда клиент открывает товар и возвращается. */
(() => {
  if (!window.RC) return;
  const { qs, renderApp } = window.RC;
  const V = { size: 'large', full: false };
  const svg = (d) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    large: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/><path d="M3 12h18"/>',
    dense: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
    max: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    min: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
  };
  const SIZES = [['large', 'Крупнее: фото подробнее'], ['dense', 'Мельче: больше товаров на экране']];
  const sizeSwitch = () => `<div class="vsw" role="group" aria-label="Размер карточек" data-testid="view-size">${SIZES.map(([code, title]) => `<button type="button" data-view-size="${code}" data-testid="view-size-${code}" aria-pressed="${V.size === code}" aria-label="${title}" title="${title}">${svg(ICON[code])}</button>`).join('')}</div>`;
  const fullBtn = () => `<button type="button" class="vfull" data-view-full data-testid="view-full" aria-pressed="${V.full}" aria-label="${V.full ? 'Свернуть: вернуть шапку и фильтры' : 'На весь экран: больше товаров на экране'}" title="${V.full ? 'Свернуть (Esc)' : 'На весь экран'}">${svg(ICON[V.full ? 'min' : 'max'])}<span>${V.full ? 'Свернуть' : 'На весь экран'}</span></button>`;
  const setFull = (on) => {
    if (V.full === on) return;
    V.full = on;
    renderApp();
    const b = qs('[data-view-full]');
    if (on) window.scrollTo({ top: 0, behavior: 'instant' });
    else if (b) b.scrollIntoView({ block: 'center', behavior: 'instant' });
    if (b) b.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('[data-view-size],[data-view-full]') : null;
    if (!t) return;
    if (t.hasAttribute('data-view-full')) { setFull(!V.full); return; }
    if (V.size === t.dataset.viewSize) return;
    V.size = t.dataset.viewSize;
    const y = window.scrollY;
    renderApp();
    window.scrollTo({ top: y, behavior: 'instant' });
    const b = qs(`[data-view-size="${V.size}"]`); if (b) b.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !V.full || !document.body.classList.contains('rc-full')) return;
    /* Сначала закрываются открытые панели и окна, и только следующим нажатием — сам режим. */
    if (e.defaultPrevented || qs('#sf-drawer') || qs('.modal.is-open')) return;
    if (document.body.classList.contains('fside-open')) { const x = qs('#fside-x'); if (x) x.click(); const fb = qs('#fbtn'); if (fb) fb.focus({ preventScroll: true }); return; }
    const a = document.activeElement;
    if (a && a.tagName === 'INPUT' && a.value) return;
    setFull(false);
  });
  /* Шапка сайта скрыта только на экране со списком в режиме «На весь экран»; на странице товара она возвращается. */
  document.addEventListener('rc:rendered', () => { document.body.classList.toggle('rc-full', V.full && !!qs('.shop--full')); });
  window.RCView = {
    get size() { return V.size; },
    get full() { return V.full; },
    get dense() { return V.size === 'dense'; },
    cls: () => (V.size === 'dense' ? 'goods--dense' : ''),
    /* Порция списка: 24 карточки, в «Мельче» и «На весь экран» 48. */
    step: () => (V.full || V.size === 'dense' ? 48 : 24),
    sizeSwitch, fullBtn,
  };
})();
