export const DOOR_OFFER_PRINT_ROOT_ID = "door-offer-print";
export const DOOR_OFFER_PRINTING_CLASS = "door-offer-printing";
export const DOOR_OFFER_BULK_PRINTING_CLASS = "door-offer-bulk-printing";

export function pickDoorOfferSheetElement(root: HTMLElement | null): HTMLElement | null {
  const pages = pickDoorOfferSheetElements(root);
  return pages[0] ?? null;
}

export function pickDoorOfferSheetElements(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return [...root.querySelectorAll(".door-offer .page")].filter(
    (node): node is HTMLElement => node instanceof HTMLElement,
  );
}

function buildDoorOfferPrintClone(page: HTMLElement): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "door-offer door-offer--print-clone";
  const main = document.createElement("main");
  main.append(page.cloneNode(true));
  wrap.append(main);
  return wrap;
}

function mountDoorOfferPrintPages(pages: HTMLElement[], bulk: boolean): boolean {
  if (!pages.length || typeof document === "undefined") return false;
  let box = document.getElementById(DOOR_OFFER_PRINT_ROOT_ID);
  if (!box) {
    box = document.createElement("div");
    box.id = DOOR_OFFER_PRINT_ROOT_ID;
    document.body.append(box);
  }
  const wrap = document.createElement("div");
  wrap.className = "door-offer door-offer--print-clone";
  const main = document.createElement("main");
  for (const page of pages) {
    main.append(page.cloneNode(true));
  }
  wrap.append(main);
  box.innerHTML = "";
  box.append(wrap);
  document.documentElement.classList.add(DOOR_OFFER_PRINTING_CLASS);
  if (bulk) document.documentElement.classList.add(DOOR_OFFER_BULK_PRINTING_CLASS);
  return true;
}

export function mountDoorOfferPrintRoot(root: HTMLElement | null): boolean {
  const page = pickDoorOfferSheetElement(root);
  if (!page) return false;
  return mountDoorOfferPrintPages([page], false);
}

export function mountDoorOfferBulkPrintRoot(root: HTMLElement | null): boolean {
  const pages = pickDoorOfferSheetElements(root);
  return mountDoorOfferPrintPages(pages, true);
}

export function unmountDoorOfferPrintRoot(): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.remove(DOOR_OFFER_PRINTING_CLASS);
  document.documentElement.classList.remove(DOOR_OFFER_BULK_PRINTING_CLASS);
  const box = document.getElementById(DOOR_OFFER_PRINT_ROOT_ID);
  if (box) box.innerHTML = "";
}

/**
 * Кабинет: подготовка листа при печати из кнопки (window.print) и из меню браузера (Ctrl+P).
 * Один путь — mount/unmount по beforeprint/afterprint и смене matchMedia('print').
 */
export function bindDoorOfferBulkBrowserPrint(host: HTMLElement | null): () => void {
  return bindDoorOfferBrowserPrintInternal(host, mountDoorOfferBulkPrintRoot);
}

export function bindDoorOfferBrowserPrint(host: HTMLElement | null): () => void {
  return bindDoorOfferBrowserPrintInternal(host, mountDoorOfferPrintRoot);
}

function bindDoorOfferBrowserPrintInternal(
  host: HTMLElement | null,
  mount: (root: HTMLElement | null) => boolean,
): () => void {
  if (!host || typeof window === "undefined") return () => undefined;

  const engage = () => mount(host);
  const release = () => unmountDoorOfferPrintRoot();

  const onBeforePrint = () => engage();
  const onAfterPrint = () => release();
  const mql = window.matchMedia("print");
  const onPrintMediaChange = () => {
    if (mql.matches) engage();
    else release();
  };

  window.addEventListener("beforeprint", onBeforePrint);
  window.addEventListener("afterprint", onAfterPrint);
  mql.addEventListener("change", onPrintMediaChange);
  onPrintMediaChange();

  return () => {
    window.removeEventListener("beforeprint", onBeforePrint);
    window.removeEventListener("afterprint", onAfterPrint);
    mql.removeEventListener("change", onPrintMediaChange);
    release();
  };
}