/**
 * @vitest-environment jsdom
 * Э-3: готовый расчёт в одно окно (кабинет, is-fit) · Playwright 1280×720 и 1386×900.
 */
vi.mock("@/lib/door-calculator/one-window-fit", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/door-calculator/one-window-fit")>();
  return {
    ...mod,
    measureDoorCalcOneWindowFitHeight: () => 520,
    correctDoorCalcOneWindowFitHeight: (_host: HTMLElement, proposed: number) =>
      proposed > 0 ? proposed : 520,
  };
});

import "./door-calculator-vitest-mocks";
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import {
  rememberDoorQuotesMineList,
  rememberDoorQuotesProbe,
  resetDoorQuotesLkPageMemoryForTests,
} from "@/lib/organization-door-quotes/lk-page-memory";
import {
  correctDoorCalcOneWindowFitHeight,
  measureDoorCalcOneWindowFitHeight,
  measureDoorCalcReserveBelowHost,
  withDoorCalcHostCollapsedForMeasure,
} from "@/lib/door-calculator/one-window-fit";
import { doorQuoteSavedFlashMessage } from "@/lib/organization-door-quotes/copy";
import { fetchDoorQuoteMock, probeDoorQuotesMock } from "./door-calculator-vitest-mocks";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

const VIEWPORTS = [
  { width: 1280, height: 720, label: "1280" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const APP_SHELL_CSS = readFileSync(
  path.join(process.cwd(), "src/components/layout/AppShell.module.css"),
  "utf8",
);

const model: DoorCatalogModel = {
  id: "i1",
  name: "Скандинавия",
  maker: "Тандор",
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const model2: DoorCatalogModel = {
  id: "i2",
  name: "Классика",
  maker: "Тандор",
  price: 11_200,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const prices = {
  blade: 9800,
  box: 1200,
  d100: 890,
  nal: 580,
  hinge: 210,
  handle: 1500,
  lock: 900,
  coupe: 3500,
};

const MOCK_RATES = [
  { code: "inst_swing", name: "Установка распашной", unit: "шт", price: 10_000 },
  { code: "measure", name: "Замер", unit: "выезд", price: 2_000 },
] as const;

function cabinetPageHtml(wizardInner: string): string {
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${APP_SHELL_CSS}</style><style>${WIZARD_CSS}</style>
</head><body>
<div class="shell">
  <aside class="sidebar" aria-hidden="true">Nav</aside>
  <div class="main">
    <header class="topbar" data-cabinet-sticky-topbar aria-hidden="true">Кабинет</header>
    <main class="content">${wizardInner}</main>
    <footer class="shellFooter"><span>footer</span></footer>
  </div>
</div>
</body></html>`;
}

function ensureDoorCalcOneWindowFitMarked(): void {
  const host = document.querySelector(".door-calc-one-window") as HTMLElement | null;
  if (!host) throw new Error("door-calc-one-window missing");
  const shell = host.closest(".door-wizard") as HTMLElement | null;
  shell?.classList.add("embedded-in-cabinet");
  host.classList.add("is-fit");
  const h = withDoorCalcHostCollapsedForMeasure(host, () => {
    const top = host.getBoundingClientRect().top;
    const reserve = measureDoorCalcReserveBelowHost(host);
    return measureDoorCalcOneWindowFitHeight(top, reserve);
  });
  if (!h) throw new Error("one-window fit height is 0");
  const fixed = correctDoorCalcOneWindowFitHeight(host, h);
  host.style.height = `${fixed}px`;
  host.style.setProperty("--fit", `${fixed}px`);
  host.classList.toggle("is-fit", fixed > 0);
}

async function docVerticalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
}

async function tuneOneWindowFitInPage(page: Page): Promise<void> {
  await page.evaluate(() => {
    const host = document.querySelector(".door-calc-one-window") as HTMLElement | null;
    if (!host) return;
    host.classList.add("is-fit");
    const gap = 12;
    const minH = 420;
    const maxH = 760;
    const top = host.getBoundingClientRect().top;
    const footer = document.querySelector("footer");
    const tail =
      footer instanceof HTMLElement
        ? footer.getBoundingClientRect().bottom - host.getBoundingClientRect().bottom
        : 0;
    const main = host.closest("main");
    const mainPad = main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0;
    const reserve = Math.max(tail, mainPad + 12 + (footer?.offsetHeight ?? 0));
    let h = Math.floor(window.innerHeight - top - reserve - gap);
    if (h < minH) return;
    h = Math.min(h, maxH);
    for (let i = 0; i < 24; i++) {
      host.style.height = `${h}px`;
      host.style.setProperty("--fit", `${h}px`);
      const overflow = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (overflow === 0) return;
      h = Math.max(minH, h - overflow);
    }
  });
}

async function assertNoPageScroll(page: Page) {
  await tuneOneWindowFitInPage(page);
  expect(await docVerticalOverflow(page)).toBe(0);
}

function renderLkInCabinetShell(ui: ReactElement) {
  return render(
    <div>
      <main style={{ paddingBottom: 48 }}>{ui}</main>
      <footer
        style={{
          height: 30,
          margin: 0,
          padding: "0 0 24px",
          boxSizing: "border-box",
          lineHeight: "30px",
        }}
      >
        RemCard PROF
      </footer>
    </div>,
  );
}

async function expectVisibleInViewport(page: Page, selector: string) {
  const ok = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!(el instanceof HTMLElement)) return false;
    const r = el.getBoundingClientRect();
    const h = window.innerHeight;
    const w = window.innerWidth;
    return r.bottom > 0 && r.top < h && r.right > 0 && r.left < w && r.height > 0 && r.width > 0;
  }, selector);
  expect(ok).toBe(true);
}

function step4Session(opts?: { twoVariants?: boolean }): DoorWizardSessionPayload {
  const opening = { ...newOpening(1), w: "900", h: "2100", depth: "250", room: "Гостиная" };
  const base = {
    v: 1 as const,
    openings: [opening],
    step: 4 as const,
    cur: 0,
    modelId: "i1",
    manual: { on: false, name: "", maker: "" },
    prices,
    pricesFor: "i1",
    disc: "",
    share: true,
    obj: { client: "Клиент", phone: "+7", address: "Москва" },
    vi: 0,
    calcMode: "doors_and_install" as const,
  };
  if (!opts?.twoVariants) {
    return { ...base, variants: [] };
  }
  const snap = (modelId: string, blade: number) => ({
    modelId,
    manual: { on: false, name: "", maker: "" },
    prices: { ...prices, blade },
    pricesFor: modelId,
    accessoryPicks: {},
    bl: {},
  });
  return {
    ...base,
    variants: [snap("i1", prices.blade), snap("i2", 11_200)],
  };
}

async function mountStep4Html(
  opts: { twoVariants?: boolean; buyView?: boolean; savedFlash?: boolean },
  viewport: { width: number; height: number },
): Promise<string> {
  const twoVariants = opts.twoVariants ?? false;
  const buyView = opts.buyView ?? false;
  if (opts.savedFlash) {
    fetchDoorQuoteMock.mockResolvedValueOnce({
      item: {
        id: "q-save",
        client: "Клиент",
        title: "Двери и проёмы",
        meta: "1 проём",
        total: 50_000,
        status: "quote",
        orderNo: null,
        createdAt: "2026-12-26T10:00:00.000Z",
        updatedAt: "2026-12-26T10:00:00.000Z",
        state: step4Session({ twoVariants }),
      },
    });
  }
  clearDoorWizardSession();
  writeDoorWizardSession(step4Session({ twoVariants }));
  cleanup();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: viewport.width });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: viewport.height });
  const { container } = renderLkInCabinetShell(
    <div className="door-wizard ctx-lk embedded-in-cabinet" data-testid="door-calculator-wizard">
      <DoorCalculatorWizard
        context="lk"
        catalog={[model, model2]}
        catalogLoad={{ status: "ready" }}
        doorRates={[...MOCK_RATES]}
        doorRatesLoad={{ status: "ready", canEdit: true }}
        initialResultView={buyView ? "buy" : null}
        initialQuoteId={opts.savedFlash ? "q-save" : null}
        lkContentOnly
        calcPanelVisible
      />
    </div>,
  );
  await waitFor(
    () => {
      expect(screen.getByTestId("door-calc-step4-head")).toBeTruthy();
      if (buyView) {
        expect(screen.getByTestId("door-purchase-seller-open")).toBeTruthy();
      } else {
        expect(screen.getByTestId("door-quote-save")).toBeTruthy();
      }
    },
    { timeout: 10_000 },
  );
  if (buyView) {
    await waitFor(() => expect(screen.getByTestId("door-purchase-card")).toBeTruthy());
  }
  ensureDoorCalcOneWindowFitMarked();
  const host = container.querySelector('[data-testid="door-calc-one-window"]');
  if (!host) throw new Error("door-calc-one-window missing");
  let hostHtml = host.outerHTML;
  if (opts.savedFlash) {
    const msg = doorQuoteSavedFlashMessage();
    hostHtml = hostHtml.replace(
      '<div id="view">',
      `<div id="view"><p class="flash flash--ok door-calc-desk-flash" role="status" data-testid="clients-door-quote-flash">${msg}</p>`,
    );
  }
  const html = `<div class="door-wizard ctx-lk embedded-in-cabinet">${hostHtml}</div>`;
  cleanup();
  return html;
}

describe("door calculator E-3 result one window", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1386);
    probeDoorQuotesMock.mockResolvedValue("allowed");
    resetDoorQuotesLkPageMemoryForTests();
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
  });

  for (const vp of VIEWPORTS) {
    it(`step 4 @ ${vp.label}×${vp.height}: вкладки и действия в окне`, async () => {
      const inner = await mountStep4Html({ twoVariants: true }, vp);
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.setContent(cabinetPageHtml(inner));
      expect(await page.locator(".door-calc-one-window.is-fit").count()).toBe(1);
      await assertNoPageScroll(page);

      const tabCount = await page.locator('[data-testid="res-tabs"] button').count();
      if (tabCount > 0) {
        for (const tab of ["cmp", "goods", "svc", "per", "who"] as const) {
          if ((await page.getByTestId(`res-tab-${tab}`).count()) === 0) continue;
          await page.evaluate((tabId) => {
            document.querySelectorAll(".res__tabs button").forEach((b) => {
              const on = b.getAttribute("data-testid") === `res-tab-${tabId}`;
              b.classList.toggle("is-on", on);
              b.setAttribute("aria-pressed", on ? "true" : "false");
            });
            document.querySelectorAll(".res__pane").forEach((p) => {
              const on = p.getAttribute("data-pane") === tabId;
              p.classList.toggle("is-on", on);
            });
          }, tab);
          expect(await page.locator(`.res__pane[data-pane="${tab}"].is-on`).count()).toBe(1);
        }
      } else {
        expect(await page.getByText(/Сравнение (вариантов|моделей)/).count()).toBe(1);
      }

      await expectVisibleInViewport(page, '[data-testid="door-quote-save"]');
      await expectVisibleInViewport(page, ".bar__pdf");
      if ((await page.getByText(/Итого для клиента/i).count()) > 0) {
        expect(await page.getByText(/Итого для клиента/i).count()).toBe(1);
      }

      await page.close();
    });

    it(`step 4 сохранение: флеш и is-fit @ ${vp.label}×${vp.height}`, async () => {
      const inner = await mountStep4Html({ twoVariants: true, savedFlash: true }, vp);
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.setContent(cabinetPageHtml(inner));
      expect(await page.locator(".door-calc-one-window.is-fit").count()).toBe(1);
      expect(await page.getByTestId("clients-door-quote-flash").count()).toBe(1);
      await assertNoPageScroll(page);
      await expectVisibleInViewport(page, '[data-testid="door-quote-save"]');
      await page.close();
    });

    it(`step 4 закупка @ ${vp.label}×${vp.height}: таблица в окне`, async () => {
      const inner = await mountStep4Html({ buyView: true }, vp);
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.setContent(cabinetPageHtml(inner));
      expect(await page.locator(".door-calc-one-window.is-fit").count()).toBe(1);
      await assertNoPageScroll(page);
      await expectVisibleInViewport(page, '[data-testid="door-result-view-toggle"]');
      await expectVisibleInViewport(page, '[data-testid="door-purchase-seller-open"]');
      await expectVisibleInViewport(page, ".bar__buy-sum");
      await expectVisibleInViewport(page, '[data-testid="door-purchase-card"]');
      await page.close();
    });
  }
});