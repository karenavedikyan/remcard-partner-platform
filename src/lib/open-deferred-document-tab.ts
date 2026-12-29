export const DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE =
  "Не удалось открыть вкладку. Разрешите всплывающие окна и повторите попытку.";

/** Синхронное окно под отложенную навигацию (обход блокировки после await). */
export function openBlankDocumentTab(): Window | null {
  if (typeof window === "undefined") return null;
  const tab = window.open("about:blank", "_blank");
  if (tab) {
    tab.opener = null;
  }
  return tab;
}

export function assignDocumentTabUrl(tab: Window, url: string): void {
  tab.location.href = url;
}

export function closeDocumentTab(tab: Window | null | undefined): void {
  if (!tab || tab.closed) return;
  try {
    tab.close();
  } catch {
    // ignore
  }
}