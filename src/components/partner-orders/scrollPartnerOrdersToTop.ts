/** Новый экран заказов начинается сверху (как enter() в прототипе routes). */
export function scrollPartnerOrdersToTop(behavior: ScrollBehavior = "auto"): void {
  if (typeof window === "undefined") return;
  const root = document.querySelector('[data-testid="partner-orders-root"]');
  if (root && typeof root.scrollIntoView === "function") {
    root.scrollIntoView({ block: "start", behavior });
    return;
  }
  try {
    if (typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior });
    }
  } catch {
    /* jsdom and некоторые встраиваемые хосты не реализуют scrollTo */
  }
}