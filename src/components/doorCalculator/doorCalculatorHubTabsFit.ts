/** Как в эталоне partner/calc-hub.js: tabsFit / tabsEdge (отступ 36 px). */
export const DOOR_CALCULATOR_HUB_TABS_EDGE_GAP_PX = 36;

export function doorCalculatorHubTabsEdge(el: HTMLElement): void {
  const rest = el.scrollWidth - el.clientWidth - el.scrollLeft;
  el.dataset.more = rest > 4 ? "1" : "0";
  el.dataset.less = el.scrollLeft > 4 ? "1" : "0";
}

export function doorCalculatorHubTabsFit(el: HTMLElement): void {
  const selected = el.querySelector<HTMLElement>(".or-tab.is-on");
  if (selected && el.scrollWidth > el.clientWidth) {
    const tabRect = selected.getBoundingClientRect();
    const listRect = el.getBoundingClientRect();
    const gap = DOOR_CALCULATOR_HUB_TABS_EDGE_GAP_PX;
    if (tabRect.left < listRect.left + gap) {
      el.scrollLeft += tabRect.left - listRect.left - gap;
    } else if (tabRect.right > listRect.right - gap) {
      el.scrollLeft += tabRect.right - listRect.right + gap;
    }
  }
  doorCalculatorHubTabsEdge(el);
}