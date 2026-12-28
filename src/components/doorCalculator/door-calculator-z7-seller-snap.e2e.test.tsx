/**
 * @vitest-environment jsdom
 * З-7: снимки реального окна «Заявка продавцу» и тоста (360 / 1386, light/dark).
 */
import { fetchDoorQuoteMock, probeDoorQuotesMock } from "./door-calculator-vitest-mocks";
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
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
    const path = url.replace(/^.*\/api\/remcard/, "");
    if (path === "/api/pro/organization/door-quotes" && (!init?.method || init.method === "GET")) {
      return new Response(JSON.stringify({ items: [], canManageOrders: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (path === `/api/pro/organization/door-quotes/${QUOTE_ID}` && init?.method !== "POST") {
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
    if (path === "/api/pro/organization/door-purchases" && init?.method === "POST") {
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
<body style="margin:0;background:var(--bg)">${inner}</body></html>`;
}

async function mountBuyWizard(openSellerDialog: boolean, withToast: boolean): Promise<string> {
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
  if (openSellerDialog || withToast) {
    await user.click(screen.getByTestId("door-purchase-seller-open"));
    await waitFor(() => expect(screen.getByTestId("door-purchase-seller-dialog")).toBeTruthy());
  }
  if (withToast) {
    const dialog = screen.getByTestId("door-purchase-seller-dialog");
    const copyBtn = () =>
      dialog.querySelector('[data-testid="door-purchase-copy-link"]') as HTMLButtonElement;
    await waitFor(() => expect(copyBtn()).toBeTruthy());
    await waitFor(() => expect(copyBtn().disabled).toBe(false));
    await user.click(copyBtn());
    await waitFor(() => expect(screen.getByTestId("door-purchase-copy-say")).toBeTruthy());
    expect(screen.getByTestId("door-purchase-copy-say").textContent).toBe(
      DOOR_PURCHASE_COPY_TOAST_TEXT,
    );
  }
  const root = document.querySelector('[data-testid="door-calculator-wizard"]');
  if (!root) throw new Error("door-calculator-wizard missing");
  return root.outerHTML;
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
      it(`seller dialog from wizard @ ${vp.label}px ${theme}`, async () => {
        const inner = await mountBuyWizard(true, false);
        const file = path.join(artifactDir, `z7-seller-dialog-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        await page.evaluate(() => {
          const d = document.querySelector<HTMLDialogElement>(
            '[data-testid="door-purchase-seller-dialog"]',
          );
          if (d && !d.open) {
            try {
              d.showModal();
            } catch {
              d.setAttribute("open", "");
            }
          }
        });
        await page.screenshot({
          path: path.join(artifactDir, `z7-seller-dialog-${vp.label}-${theme}.png`),
          fullPage: false,
        });
        expect(await page.getByTestId("door-purchase-seller-dialog").isVisible()).toBe(true);
        await page.close();
      });

      it(`copy toast above bar @ ${vp.label}px ${theme}`, async () => {
        const inner = await mountBuyWizard(false, true);
        const file = path.join(artifactDir, `z7-copy-toast-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        const toast = page.getByTestId("door-purchase-copy-say");
        expect(await toast.isVisible()).toBe(true);
        const bar = page.locator("#bar");
        const toastBox = await toast.boundingBox();
        const barBox = await bar.boundingBox();
        expect(toastBox).toBeTruthy();
        expect(barBox).toBeTruthy();
        if (toastBox && barBox) {
          expect(toastBox.y + toastBox.height).toBeLessThanOrEqual(barBox.y + 8);
          expect(toastBox.y).toBeGreaterThan(0);
        }
        await page.screenshot({
          path: path.join(artifactDir, `z7-copy-toast-${vp.label}-${theme}.png`),
          fullPage: false,
        });
        await page.close();
      });
    }
  }
});