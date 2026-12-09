/** Как `enter()` в partner/routes.js: новый экран мастера начинается сверху. */
export function scrollRepairProjectsSectionToTop(
  behavior: ScrollBehavior = "auto",
): void {
  if (typeof window === "undefined") return;
  const sec = document.querySelector(
    '[data-testid="routes-section"], [data-testid="rt-calc-page"], [data-testid="rt-offer-page"], [data-testid="rt-stage-workspace"], [data-testid="rt-req"], [data-testid="kp-public"], [data-testid="pj-public"]',
  );
  const wizard = sec?.querySelector(
    '[data-testid="rt-wizard"], .rt-wizard-sub',
  );
  if (wizard && sec) {
    const top = Math.max(
      0,
      Math.round(sec.getBoundingClientRect().top + window.scrollY - 12),
    );
    window.scrollTo({ top, behavior });
    return;
  }
  window.scrollTo({ top: 0, behavior });
}