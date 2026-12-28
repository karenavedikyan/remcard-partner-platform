/**
 * @vitest-environment jsdom
 * Playwright: З-6 — разметка DoorPurchasePublicView @ 360 / 1386, светлая и тёмная тема.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import type { PublicDoorPurchaseGetResponse } from "@/lib/organization-door-purchases/types";
import { DoorPurchasePublicView } from "./DoorPurchasePublicView";

const TOKEN = "e2e-zakupka-layout";
const VIEWPORTS = [
  { width: 360, height: 900, label: "360" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const DP_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-purchase-public.css"),
  "utf8",
);

const LAYOUT_PAYLOAD: PublicDoorPurchaseGetResponse = {
  status: "sent",
  title: "Двери и проёмы",
  seller: "Оптовик",
  from: "Организация длинного названия для переноса строки",
  lines: [{ k: "box", name: "Короб стандартный", unit: "шт", qty: 3 }],
  answer: null,
  invoice: null,
};

function installPublicFetch(body: PublicDoorPurchaseGetResponse) {
  return vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.includes("/api/remcard")) {
      throw new Error(`unexpected fetch ${url}`);
    }
    const apiPath = url.replace(/^.*\/api\/remcard/, "");
    if ((init?.method ?? "GET") === "GET" && apiPath === `/api/public/door-purchases/${TOKEN}`) {
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ error: "unhandled" }), { status: 404 });
  });
}

function wrapRenderedBody(bodyHtml: string, theme: "light" | "dark"): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head>
<meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style><style>${DP_CSS}</style></head>
<body class="rt-scope">${bodyHtml}</body></html>`;
}

async function renderDoorPurchasePublicHtml(theme: "light" | "dark"): Promise<string> {
  cleanup();
  vi.restoreAllMocks();
  installPublicFetch(LAYOUT_PAYLOAD);
  localStorage.setItem("remcard-theme", theme);
  document.documentElement.setAttribute("data-theme", theme);
  document.body.innerHTML = "";
  render(<DoorPurchasePublicView token={TOKEN} />);
  await screen.findByTestId("dp-public-form");
  await waitFor(() => {
    expect(document.documentElement.getAttribute("data-theme")).toBe(theme);
  });
  const bodyHtml = document.body.innerHTML;
  cleanup();
  vi.restoreAllMocks();
  return wrapRenderedBody(bodyHtml, theme);
}

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_PURCHASE_PUBLIC_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-purchase-public-layout-"));
}

async function measureForm(page: Page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="dp-public-form"]') as HTMLElement | null;
    if (!root) throw new Error("form missing");
    const price = root.querySelector('[data-testid="dp-public-price-box"]') as HTMLElement | null;
    const avail = root.querySelector('[data-testid="dp-public-avail-box"]') as HTMLElement | null;
    const term = root.querySelector('[data-testid="dp-public-term"]') as HTMLElement | null;
    if (!price || !avail || !term) throw new Error("fields missing");
    const pr = price.getBoundingClientRect();
    const ar = avail.getBoundingClientRect();
    const tr = term.getBoundingClientRect();
    const overlap =
      pr.left < ar.right - 1 &&
      ar.left < pr.right - 1 &&
      pr.top < ar.bottom - 1 &&
      ar.top < pr.bottom - 1;
    const docW = document.documentElement.clientWidth;
    const table = root.querySelector(".dp-public__table") as HTMLElement | null;
    const tableW = table?.getBoundingClientRect().width ?? 0;
    return {
      docW,
      scrollW: document.documentElement.scrollWidth,
      overlap,
      termMatchesTable: tableW > 0 ? Math.abs(tr.width - tableW) < 3 : true,
      theme: document.documentElement.getAttribute("data-theme"),
    };
  });
}

describe("door purchase public layout (playwright)", () => {
  let browser: Browser;
  const artifactDir = resolveArtifactDir();
  const htmlByTheme: Record<"light" | "dark", string> = { light: "", dark: "" };

  beforeAll(async () => {
    for (const theme of ["light", "dark"] as const) {
      htmlByTheme[theme] = await renderDoorPurchasePublicHtml(theme);
      writeFileSync(path.join(artifactDir, `dp-public-view-${theme}.html`), htmlByTheme[theme]);
    }
    browser = await chromium.launch();
  }, 120_000);

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await browser?.close();
    if (!process.env.DOOR_PURCHASE_PUBLIC_SNAP_DIR?.trim()) {
      rmSync(artifactDir, { recursive: true, force: true });
    }
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`zakupka form ${vp.label}px ${theme}`, async () => {
        const file = path.join(artifactDir, `dp-public-${vp.label}-${theme}.html`);
        writeFileSync(file, htmlByTheme[theme]);

        const page = await browser.newPage();
        try {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(`file://${file}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector('[data-testid="dp-public-form"]');

          const m = await measureForm(page);
          expect(m.theme).toBe(theme);
          expect(m.scrollW).toBeLessThanOrEqual(m.docW + 2);
          expect(m.overlap).toBe(false);
          if (vp.width <= 400) {
            expect(m.termMatchesTable).toBe(true);
          }
          expect(await page.getByTestId("dp-public-from").textContent()).toMatch(/Заявка от:/);
          const title = (await page.getByTestId("dp-public-title").textContent()) ?? "";
          expect(title).toMatch(/Двери и проёмы · 1 позиция · для: Оптовик/);
          expect(await page.getByTestId("dp-public-submit").isDisabled()).toBe(true);
        } finally {
          await page.close();
        }
      });
    }
  }
});