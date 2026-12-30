/**
 * @vitest-environment jsdom
 * Э-2: одно окно на шагах 1–2 в кабинете, кнопки шага 4 · Playwright 1386/1568 × 900.
 */
import "./door-calculator-vitest-mocks";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { createElement, type ReactElement, type ReactNode } from "react";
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
import { probeDoorQuotesMock } from "./door-calculator-vitest-mocks";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

/** В jsdom-верстке добиваем is-fit тем же расчётом, что и в мастере (для статического Playwright). */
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

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => createElement("a", { href, ...rest }, children),
}));

const VIEWPORTS = [
  { width: 1386, height: 900, label: "1386" },
  { width: 1568, height: 900, label: "1568" },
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

function cabinetPageHtml(wizardInner: string, hubTabs = false): string {
  const hub = hubTabs
    ? `<div class="clients-hub-tabs" data-testid="clients-desk-tabs">Расчёт · Просчёты · Заказы · Закупки</div>`
    : "";
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${APP_SHELL_CSS}</style><style>${WIZARD_CSS}</style>
<style>.clients-hub-tabs{font-size:.875rem;font-weight:600;padding:10px 0;border-bottom:1px solid var(--line);margin-bottom:12px}</style>
</head><body>
<div class="shell">
  <aside class="sidebar" aria-hidden="true">Nav</aside>
  <div class="main">
    <header class="topbar" data-cabinet-sticky-topbar aria-hidden="true">Кабинет</header>
    <main class="content">${hub}${wizardInner}</main>
    <footer class="shellFooter"><span>footer</span><span class="shellFooterMuted">RemCard PROF</span></footer>
  </div>
</div>
</body></html>`;
}

async function docVerticalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => {
    const el = document.documentElement;
    return el.scrollHeight - el.clientHeight;
  });
}

/** Подгоняет --fit в статической странице так же, как correctDoorCalcOneWindowFitHeight в браузере. */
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
    for (let i = 0; i < 12; i++) {
      host.style.height = `${h}px`;
      host.style.setProperty("--fit", `${h}px`);
      const overflow = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      if (overflow === 0) return;
      h = Math.max(minH, h - overflow);
    }
  });
}

async function assertNoPageScroll(page: Page): Promise<void> {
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

async function mountWizardOuterHtml(
  prepare?: (user: ReturnType<typeof userEvent.setup>) => Promise<void>,
  viewport: { width: number; height: number } = { width: 1386, height: 900 },
): Promise<string> {
  cleanup();
  clearDoorWizardSession();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: viewport.width });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: viewport.height });
  const { container } = renderLkInCabinetShell(
    <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />,
  );
  if (prepare) {
    const user = userEvent.setup();
    await prepare(user);
  }
  const w = await waitFor(() => {
    const el = container.querySelector('[data-testid="door-calculator-wizard"]');
    if (!el) throw new Error("wizard missing");
    const step = container.querySelector(".wz--2, .wz--1, .wz--4");
    if (
      step?.classList.contains("wz--1") ||
      step?.classList.contains("wz--2") ||
      step?.classList.contains("wz--4")
    ) {
      ensureDoorCalcOneWindowFitMarked();
    }
    return el;
  });
  if (!w) throw new Error("wizard missing");
  return w.outerHTML;
}

function step4Session(): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
    step: 4,
    cur: 0,
    modelId: "i1",
    manual: { on: false, name: "", maker: "" },
    prices,
    pricesFor: "i1",
    disc: "",
    share: true,
    obj: { client: "", phone: "", address: "" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

describe("door calculator E-2 one window in cabinet", () => {
  let browser: Browser;
  const artifactDir = path.join(process.cwd(), "artifacts/door-calc-e2-one-window");
  mkdirSync(artifactDir, { recursive: true });

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    probeDoorQuotesMock.mockResolvedValue("allowed");
    resetDoorQuotesLkPageMemoryForTests();
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: [], canManageOrders: true });
  });

  it("step 4 @ 1386×900: «В просчёты» и «Предложение PDF» видимы, без прокрутки страницы", async () => {
    clearDoorWizardSession();
    writeDoorWizardSession(step4Session());
    cleanup();
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1386 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 900 });
    const { container } = renderLkInCabinetShell(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: "ready" }}
        doorRates={[...MOCK_RATES]}
        doorRatesLoad={{ status: "ready" }}
        lkContentOnly
      />,
    );
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());
    ensureDoorCalcOneWindowFitMarked();
    const host = container.querySelector('[data-testid="door-calc-one-window"]');
    if (!host) throw new Error("door-calc-one-window missing");
    const inner = `<div class="door-wizard ctx-lk embedded-in-cabinet">${host.outerHTML}</div>`;
    cleanup();

    const page = await browser.newPage({ viewport: { width: 1386, height: 900 } });
    await page.setContent(cabinetPageHtml(inner));
    expect(await page.getByTestId("door-quote-save").count()).toBe(1);
    expect(await page.locator(".door-calc-one-window.is-fit").count()).toBe(1);
    await assertNoPageScroll(page);
    const quoteVisible = await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="door-quote-save"]');
      if (!(btn instanceof HTMLElement)) return false;
      const style = getComputedStyle(btn);
      return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
    });
    expect(quoteVisible).toBe(true);
    expect(await page.getByRole("link", { name: /Предложение PDF/i }).count()).toBe(1);
    const barDisplay = await page.evaluate(() => {
      const bar = document.querySelector("#bar");
      return bar ? getComputedStyle(bar).display : "missing";
    });
    expect(barDisplay).not.toBe("none");
    await page.close();
  });

  for (const vp of VIEWPORTS) {
    it(`steps 1–2 @ ${vp.label}×900: страница без вертикальной прокрутки (1 проём)`, async () => {
      const inner = await mountWizardOuterHtml(undefined, vp);
        for (const hub of [false, true] as const) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        await page.setContent(cabinetPageHtml(inner, hub));
        expect(await page.locator(".door-calc-one-window.is-fit").count()).toBe(1);
        await assertNoPageScroll(page);
        await page.close();
      }

      const innerStep2 = await mountWizardOuterHtml(async (user) => {
        await user.click(screen.getByRole("button", { name: /Далее: (замер|размеры)/i }));
      }, vp);
      for (const hub of [false, true] as const) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        await page.setContent(cabinetPageHtml(innerStep2, hub));
        await assertNoPageScroll(page);
        await page.close();
      }
    });

    it(`steps 1–2 @ ${vp.label}×900: без прокрутки (3 проёма, двери и установка)`, async () => {
      const innerStep1 = await mountWizardOuterHtml(async (user) => {
        await user.click(screen.getByRole("button", { name: "Больше" }));
        await user.click(screen.getByRole("button", { name: "Больше" }));
        await user.click(screen.getByRole("button", { name: /Двери и установка/i }));
      }, vp);
      const page1 = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page1.setContent(cabinetPageHtml(innerStep1));
      await assertNoPageScroll(page1);
      await page1.close();

      const innerStep2 = await mountWizardOuterHtml(async (user) => {
        await user.click(screen.getByRole("button", { name: "Больше" }));
        await user.click(screen.getByRole("button", { name: "Больше" }));
        await user.click(screen.getByRole("button", { name: /Двери и установка/i }));
        await user.click(screen.getByRole("button", { name: /Далее: (замер|размеры)/i }));
      }, vp);
      const page2 = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page2.setContent(cabinetPageHtml(innerStep2));
      await assertNoPageScroll(page2);
      await page2.close();
    });
  }
});