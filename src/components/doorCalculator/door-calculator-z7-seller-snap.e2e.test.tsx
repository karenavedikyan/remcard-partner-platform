/**
 * @vitest-environment jsdom
 * З-7: снимки модального окна «Заявка продавцу» и тоста (360 / 1386, light/dark).
 */
import { fetchDoorQuoteMock, probeDoorQuotesMock } from "./door-calculator-vitest-mocks";
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { DOOR_PURCHASE_COPY_TOAST_TEXT } from "./door-purchase-copy-toast";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

const VIEWPORTS = [
  { width: 360, height: 800, label: "360" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const COPY_BTN_CSS = readFileSync(
  path.join(process.cwd(), "src/components/ui/CopyButton.module.css"),
  "utf8",
);

const QUOTE_ID = "dq-z7-snap";

const model: DoorCatalogModel = {
  id: "i1",
  name: "Скандинавия",
  maker: "Тандор",
  price: 9800,
  purchasePrice: 6100,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const accessories: DoorAccessoryCatalogItem[] = [
  { kind: "box", name: "Короб тест", price: 1200, purchasePrice: 780 },
  { kind: "hinge", name: "Петля А", price: 210, purchasePrice: 111 },
];

const prices = {
  blade: 9800,
  box: 1200,
  hinge: 210,
  nal: 580,
  d100: 890,
  handle: 1500,
  lock: 900,
};

const Z7_PAGE_SCRIPT = `
function doorZ7PositionCopyToast(){
  var panel=document.querySelector('#bar > .bar');
  var toast=document.querySelector('[data-testid="door-purchase-copy-say"]');
  if(!panel||!toast)return;
  var rect=panel.getBoundingClientRect();
  toast.style.bottom=Math.max(10,window.innerHeight-rect.top+10)+'px';
}
function doorZ7OpenSellerDialog(){
  var d=document.querySelector('[data-testid="door-purchase-seller-dialog"]');
  if(d&&typeof d.showModal==='function'&&!d.open)d.showModal();
  else if(d)d.setAttribute('open','');
}
document.addEventListener('DOMContentLoaded',function(){
  doorZ7OpenSellerDialog();
  doorZ7PositionCopyToast();
});
window.addEventListener('resize',doorZ7PositionCopyToast);
`;

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_CALC_Z7_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-calc-z7-snap-"));
}

function baseSession(): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
    step: 4,
    cur: 0,
    modelId: "i1",
    manual: { on: false, name: "", maker: "" },
    prices,
    pricesFor: "i1",
    accessoryPicks: { box: "Короб тест", hinge: "Петля А" },
    disc: "",
    share: true,
    obj: { client: "Клиент", phone: "", address: "" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

function installFetch() {
  const origFetch = global.fetch.bind(global);
  vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.includes("/api/remcard")) return origFetch(input, init);
    const apiPath = url.replace(/^.*\/api\/remcard/, "");
    if (apiPath === "/api/pro/organization/door-quotes" && (!init?.method || init.method === "GET")) {
      return new Response(JSON.stringify({ items: [], canManageOrders: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (apiPath === `/api/pro/organization/door-quotes/${QUOTE_ID}` && init?.method !== "POST") {
      return new Response(
        JSON.stringify({
          item: {
            id: QUOTE_ID,
            client: "Клиент",
            title: "Двери",
            meta: "",
            total: 10000,
            status: "draft",
            orderNo: null,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
            state: baseSession(),
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (apiPath === "/api/pro/organization/door-purchases" && init?.method === "POST") {
      const body = JSON.parse(String(init.body ?? "{}")) as { send?: boolean };
      return new Response(
        JSON.stringify({
          item: {
            id: "dp-snap",
            quoteId: QUOTE_ID,
            orderNo: null,
            client: "Клиент",
            seller: "",
            status: body.send ? "sent" : "draft",
            title: "Двери",
            lines: [],
            total: 0,
            date: "2026-01-01",
            token: body.send ? "tok-snap" : null,
            answer: null,
            invoice: null,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ error: "unhandled" }), { status: 404 });
  });
}

function pageHtml(inner: string, theme: (typeof THEMES)[number]): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style><style>${COPY_BTN_CSS}</style></head>
<body style="margin:0;background:var(--bg);min-height:100vh">${inner}<script>${Z7_PAGE_SCRIPT}</script></body></html>`;
}

async function mountBuyWizard(mode: "dialog" | "toast"): Promise<string> {
  clearDoorWizardSession();
  writeDoorWizardSession(baseSession());
  installFetch();
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    writable: true,
    value: { writeText: vi.fn(async () => undefined) },
  });
  render(
    <DoorCalculatorWizard
      context="lk"
      initialQuoteId={QUOTE_ID}
      catalog={[model]}
      catalogLoad={{ status: "ready" }}
      accessories={accessories}
      accessoriesLoad={{ status: "ready" }}
      doorRates={[]}
      doorRatesLoad={{ status: "ready", canEdit: true }}
    />,
  );
  await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy());
  const user = userEvent.setup();
  await user.click(screen.getByTestId("door-result-view-buy"));
  if (mode === "dialog" || mode === "toast") {
    await user.click(screen.getByTestId("door-purchase-seller-open"));
    const dialog = await screen.findByTestId("door-purchase-seller-dialog");
    await waitFor(() => expect((dialog as HTMLDialogElement).open).toBe(true));
  }
  if (mode === "toast") {
    const dialog = screen.getByTestId("door-purchase-seller-dialog");
    const copyBtn = () =>
      dialog.querySelector('[data-testid="door-purchase-copy-link"]') as HTMLButtonElement;
    await waitFor(() => expect(copyBtn().disabled).toBe(false));
    await user.click(copyBtn());
    await waitFor(() => expect(screen.getByTestId("door-purchase-copy-say")).toBeTruthy());
    expect(screen.getByTestId("door-purchase-copy-say").textContent).toBe(
      DOOR_PURCHASE_COPY_TOAST_TEXT,
    );
  }
  if (mode === "dialog") {
    const dialogEl = document.querySelector('[data-testid="door-purchase-seller-dialog"]');
    if (!dialogEl) throw new Error("door-purchase-seller-dialog missing");
    return `<div class="door-wizard ctx-lk">${dialogEl.outerHTML}</div>`;
  }
  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
}

async function openSellerDialogModal(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const d = document.querySelector<HTMLDialogElement>(
      '[data-testid="door-purchase-seller-dialog"]',
    );
    if (d && !d.open) d.showModal();
  });
}

async function assertSellerDialogInViewport(
  page: Page,
  vpWidth: number,
  vpHeight: number,
): Promise<void> {
  await openSellerDialogModal(page);
  const dialog = page.locator('[data-testid="door-purchase-seller-dialog"]');
  await dialog.waitFor({ state: "visible" });
  expect(await page.getByRole("heading", { name: "Заявка продавцу" }).isVisible()).toBe(true);
  const box = await dialog.boundingBox();
  expect(box).toBeTruthy();
  if (!box) return;
  expect(box.x).toBeLessThan(vpWidth);
  expect(box.x + box.width).toBeGreaterThan(0);
  expect(box.y).toBeLessThan(vpHeight);
  expect(box.y + box.height).toBeGreaterThan(0);
  expect(box.width).toBeGreaterThan(180);
  expect(box.height).toBeGreaterThan(180);
}

async function assertToastAboveVisibleBarPanel(page: Page): Promise<void> {
  const toast = page.getByTestId("door-purchase-copy-say");
  expect(await toast.isVisible()).toBe(true);
  const panel = page.locator("#bar > .bar");
  const toastBox = await toast.boundingBox();
  const panelBox = await panel.boundingBox();
  expect(toastBox).toBeTruthy();
  expect(panelBox).toBeTruthy();
  if (!toastBox || !panelBox) return;
  expect(toastBox.y + toastBox.height).toBeLessThanOrEqual(panelBox.y + 2);
  expect(panelBox.y).toBeGreaterThan(toastBox.y);
}

describe("door calculator Z-7 seller snap (playwright)", () => {
  let browser: Browser;
  const artifactDir = resolveArtifactDir();

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser.close();
    if (!process.env.DOOR_CALC_Z7_SNAP_DIR?.trim()) {
      rmSync(artifactDir, { recursive: true, force: true });
    }
  });

  beforeEach(() => {
    probeDoorQuotesMock.mockResolvedValue("allowed");
    fetchDoorQuoteMock.mockImplementation(async (id: string) => ({
      item: {
        id,
        client: "Клиент",
        title: "Двери",
        meta: "",
        total: 10000,
        status: "quote" as const,
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        state: baseSession(),
      },
    }));
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`seller dialog modal in frame @ ${vp.label}px ${theme}`, async () => {
        const inner = await mountBuyWizard("dialog");
        const file = path.join(artifactDir, `z7-seller-dialog-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await assertSellerDialogInViewport(page, vp.width, vp.height);
        await page.screenshot({
          path: path.join(artifactDir, `z7-seller-dialog-${vp.label}-${theme}.png`),
          fullPage: false,
        });
        await page.close();
      });

      it(`seller dialog copy hover @ ${vp.label}px ${theme}`, async () => {
        const inner = await mountBuyWizard("dialog");
        const file = path.join(artifactDir, `z7-seller-dialog-hover-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await openSellerDialogModal(page);
        await page
          .locator('[data-testid="door-purchase-seller-dialog"] [data-testid="door-purchase-copy-link"]')
          .hover();
        await assertSellerDialogInViewport(page, vp.width, vp.height);
        await page.screenshot({
          path: path.join(artifactDir, `z7-seller-dialog-hover-${vp.label}-${theme}.png`),
          fullPage: false,
        });
        await page.close();
      });

      it(`copy toast above visible bar panel @ ${vp.label}px ${theme}`, async () => {
        const inner = await mountBuyWizard("toast");
        const file = path.join(artifactDir, `z7-copy-toast-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await assertToastAboveVisibleBarPanel(page);
        await page.screenshot({
          path: path.join(artifactDir, `z7-copy-toast-${vp.label}-${theme}.png`),
          fullPage: false,
        });
        await page.close();
      });
    }
  }
});