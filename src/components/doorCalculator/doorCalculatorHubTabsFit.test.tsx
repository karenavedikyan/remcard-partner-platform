/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, beforeEach } from "vitest";
import {
  DOOR_CALCULATOR_HUB_TABS_EDGE_GAP_PX,
  doorCalculatorHubTabsEdge,
  doorCalculatorHubTabsFit,
} from "./doorCalculatorHubTabsFit";

const TAB_DEFS = [
  ["calc", "Расчёт", 0],
  ["quotes", "Просчёты", 2],
  ["orders", "Заказы", 1],
  ["buys", "Закупки", 3],
  ["tasks", "Задания", 1],
  ["stats", "Сводка", 0],
] as const;

function mountHubTabs(active: string, withCounts: boolean): HTMLElement {
  const list = document.createElement("div");
  list.className = "or-tabs or-tabs--hub ch-tabs";
  list.style.cssText =
    "display:flex;flex-wrap:nowrap;overflow-x:auto;width:320px;gap:24px;padding:0;border:0";
  for (const [id, label, n] of TAB_DEFS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `or-tab${id === active ? " is-on" : ""}`;
    btn.dataset.id = id;
    btn.textContent = label;
    if (withCounts && n > 0) {
      btn.innerHTML = `${label}<em class="cd-n">${n}</em>`;
    }
    list.appendChild(btn);
  }
  document.body.appendChild(list);
  return list;
}

function selectedFullyVisible(list: HTMLElement): boolean {
  const on = list.querySelector<HTMLElement>(".or-tab.is-on");
  if (!on) return false;
  const a = on.getBoundingClientRect();
  const b = list.getBoundingClientRect();
  return a.left >= b.left - 0.5 && a.right <= b.right + 0.5;
}

function addCounts(list: HTMLElement): void {
  for (const [id, label, n] of TAB_DEFS) {
    if (n <= 0) continue;
    const btn = list.querySelector<HTMLElement>(`[data-id="${id}"]`);
    if (btn) btn.innerHTML = `${label}<em class="cd-n">${n}</em>`;
  }
}

describe("doorCalculatorHubTabsFit", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("оставляет выбранную вкладку целиком в ряду после появления счётчиков", () => {
    for (const active of ["buys", "tasks", "stats"] as const) {
      const list = mountHubTabs(active, false);
      doorCalculatorHubTabsFit(list);
      addCounts(list);
      doorCalculatorHubTabsFit(list);
      expect(selectedFullyVisible(list), active).toBe(true);
    }
  });

  it("задаёт data-more и data-less по прокрутке", () => {
    const list = mountHubTabs("stats", true);
    Object.defineProperty(list, "scrollWidth", { value: 600, configurable: true });
    Object.defineProperty(list, "clientWidth", { value: 320, configurable: true });
    list.scrollLeft = 280;
    doorCalculatorHubTabsEdge(list);
    expect(list.dataset.less).toBe("1");
    expect(list.dataset.more).toBe("0");
  });

  it("использует отступ 36 px как в эталоне", () => {
    expect(DOOR_CALCULATOR_HUB_TABS_EDGE_GAP_PX).toBe(36);
  });
});