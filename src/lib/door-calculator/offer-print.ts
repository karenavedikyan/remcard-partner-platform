export const DOOR_OFFER_PRINT_ROOT_ID = "door-offer-print";
export const DOOR_OFFER_PRINTING_CLASS = "door-offer-printing";

export function pickDoorOfferSheetElement(root: HTMLElement | null): HTMLElement | null {
  if (!root) return null;
  const page = root.querySelector(".door-offer .page");
  return page instanceof HTMLElement ? page : null;
}

function buildDoorOfferPrintClone(page: HTMLElement): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "door-offer door-offer--print-clone";
  const main = document.createElement("main");
  main.append(page.cloneNode(true));
  wrap.append(main);
  return wrap;
}

export function mountDoorOfferPrintRoot(root: HTMLElement | null): boolean {
  const page = pickDoorOfferSheetElement(root);
  if (!page || typeof document === "undefined") return false;
  let box = document.getElementById(DOOR_OFFER_PRINT_ROOT_ID);
  if (!box) {
    box = document.createElement("div");
    box.id = DOOR_OFFER_PRINT_ROOT_ID;
    document.body.append(box);
  }
  box.innerHTML = buildDoorOfferPrintClone(page).outerHTML;
  document.documentElement.classList.add(DOOR_OFFER_PRINTING_CLASS);
  return true;
}

export function unmountDoorOfferPrintRoot(): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.remove(DOOR_OFFER_PRINTING_CLASS);
  const box = document.getElementById(DOOR_OFFER_PRINT_ROOT_ID);
  if (box) box.innerHTML = "";
}

/**
 * Кабинет: подготовка листа при печати из кнопки (window.print) и из меню браузера (Ctrl+P).
 * Один путь — mount/unmount по beforeprint/afterprint и смене matchMedia('print').
 */
export function bindDoorOfferBrowserPrint(host: HTMLElement | null): () => void {
  if (!host || typeof window === "undefined") return () => undefined;

  const engage = () => mountDoorOfferPrintRoot(host);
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