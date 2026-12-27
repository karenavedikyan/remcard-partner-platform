/**
 * @vitest-environment jsdom
 * З-3: вид «Закупка» на шаге «Расчёт готов».
 */
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import {
  postDoorQuoteMock,
  probeDoorQuotesMock,
} from "./door-calculator-vitest-mocks";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

const VIEWPORTS = [
  { width: 360, height: 800, label: "360" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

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
  { kind: "hinge", name: "Петля без закупки", price: 210 },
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
    accessoryPicks: { box: "Короб тест", hinge: "Петля без закупки" },
    disc: "",
    share: true,
    obj: { client: "Клиент", phone: "", address: "" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

function pageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

async function assertNoPageOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(overflow.doc).toBeLessThanOrEqual(overflow.inner + 2);
}

async function mountStep4(canEdit: boolean) {
  clearDoorWizardSession();
  writeDoorWizardSession(baseSession());
  render(
    <DoorCalculatorWizard
      context="lk"
      catalog={[model]}
      catalogLoad={{ status: "ready" }}
      accessories={accessories}
      accessoriesLoad={{ status: "ready" }}
      doorRates={[]}
      doorRatesLoad={{ status: "ready", canEdit }}
    />,
  );
  await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy());
}

describe("door calculator Z-3 buy view", () => {
  let browser: Browser;
  const artifactDir = mkdtempSync(path.join(os.tmpdir(), "door-calc-z3-snap-"));
  mkdirSync(artifactDir, { recursive: true });

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    probeDoorQuotesMock.mockResolvedValue("allowed");
    postDoorQuoteMock.mockImplementation(async (body: { state?: Record<string, unknown> }) => ({
      locked: false,
      item: {
        id: "dq-z3",
        client: "Клиент",
        title: "Двери и проёмы",
        meta: "1 проём",
        total: 10000,
        status: "quote",
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        state: body.state,
      },
    }));
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    postDoorQuoteMock.mockClear();
    probeDoorQuotesMock.mockClear();
  });

  it("employee has no view toggle", async () => {
    await mountStep4(false);
    expect(screen.queryByTestId("door-result-view-toggle")).toBeNull();
    expect(screen.queryByTestId("door-purchase-card")).toBeNull();
  });

  it("owner: empty purchase when catalog has no purchasePrice; totals exclude it; save has no purchase draft", async () => {
    await mountStep4(true);
    const user = userEvent.setup();
    await user.click(screen.getByTestId("door-result-view-buy"));

    const hingeRow = screen.getByTestId("door-purchase-row-hinge");
    const hingeInput = within(hingeRow).getByTestId("door-purchase-unit") as HTMLInputElement;
    expect(hingeInput.value).toBe("");

    const totalEl = screen.getByTestId("door-purchase-total");
    expect(totalEl.textContent).toMatch(/8[\s\u00a0]?440/);
    expect(screen.getByTestId("door-purchase-unpriced").textContent).toMatch(/без цены:\s*\d+/);

    await user.clear(hingeInput);
    await user.type(hingeInput, "199");
    await user.click(screen.getByTestId("door-quote-save"));

    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalled());
    const body = postDoorQuoteMock.mock.calls.at(-1)?.[0] as {
      state?: Record<string, unknown>;
    };
    const stateJson = JSON.stringify(body.state ?? {});
    expect(stateJson).not.toMatch(/purchaseDraft|purchaseEst|6100|"199"/);
    expect(stateJson).toContain("9800");
  });

  it("layout at 360 and 1386 px in two themes without horizontal scroll", async () => {
    await mountStep4(true);
    const user = userEvent.setup();
    await user.click(screen.getByTestId("door-result-view-buy"));
    const inner = document.querySelector(".door-wizard")?.outerHTML ?? "";
    expect(inner.length).toBeGreaterThan(100);

    for (const theme of THEMES) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        const file = path.join(artifactDir, `buy-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(inner, theme));
        await page.goto(`file://${file}`);
        await assertNoPageOverflow(page);
        await page.close();
      }
    }
  });
});