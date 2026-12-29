/**
 * @vitest-environment jsdom
 * Playwright: Д-5 — PDF предложения дверей из кабинета @ 390 / 1386, одна страница A4, «Межкомнатная» в одну строку.
 */
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import { newOpening } from "@/lib/doorCalculator/calc";
import { buildOfferPayload, encodeOfferPayload } from "@/lib/doorCalculator/offer";
import { DoorOfferPage } from "./DoorOfferPage";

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
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const OFFER_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-offer.css"),
  "utf8",
);

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_OFFER_D5_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-offer-d5-snap-"));
}

function pdfPageCount(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const named = text.match(/\/Type\s*\/Pages[^]*?\/Count\s+(\d+)/);
  if (named) return Number(named[1]);
  const hits = text.match(/\/Type\s*\/Page\b/g);
  return hits?.length ?? 0;
}

function cabinetOfferHtml(inner: string, theme: "light" | "dark", bundleJs: string): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  const shellCss = `
.cabinet-shell{display:grid;grid-template-columns:var(--sidebar-width,14.875rem) minmax(0,1fr);min-width:0;min-height:100vh}
.cabinet-nav{background:var(--surface);border-right:1px solid var(--line);padding:1rem;font-weight:800}
.cabinet-main{min-width:0;position:relative;display:flex;flex-direction:column;min-height:100vh}
.cabinet-topbar{
  position:fixed;left:var(--sidebar-width,14.875rem);right:0;top:0;z-index:10;
  min-height:var(--topbar-height,4.75rem);box-sizing:border-box;
  display:flex;align-items:center;padding:0 1.625rem;font-weight:800;
  background:var(--surface);border-bottom:1px solid var(--line);
}
.cabinet-bottom-nav{
  margin-top:auto;padding:12px 1rem;font-weight:800;border-top:1px solid var(--line);
  background:var(--surface);
}`;
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${OFFER_CSS}</style><style>${shellCss}</style></head>
<body><div class="cabinet-shell"><aside class="cabinet-nav" data-testid="cabinet-nav">Меню кабинета партнёра</aside>
<div class="cabinet-main"><header class="cabinet-topbar" data-testid="cabinet-topbar">Шапка кабинета</header>
<div class="cabinet-offer-host">${inner}</div>
<nav class="cabinet-bottom-nav" data-testid="cabinet-bottom-nav">Нижнее меню кабинета</nav></div></div>
<script>${bundleJs}</script>
<script>
var host = document.querySelector('[data-testid="door-offer-page"]');
DoorOfferPrint.bindDoorOfferBrowserPrint(host instanceof HTMLElement ? host : null);
document.getElementById('print')?.addEventListener('click', function () { window.print(); });
</script>
</body></html>`;
}

async function mountOfferHtml(): Promise<string> {
  cleanup();
  const model = {
    id: "i1",
    name: "Модель",
    maker: "A",
    price: 9800,
    blades: [{ w: 800, from: 851, to: 940 }],
    section: "inter" as const,
  };
  const payload = buildOfferPayload(
    [{ ...newOpening(1), type: "inter", room: "", w: "900", h: "2100" }],
    model,
    { blade: 9800 },
    0,
    true,
    { client: "Клиент", phone: "", address: "" },
  );
  window.location.hash = encodeOfferPayload(payload);

  render(
    <DoorOfferPage
      context="lk"
      initialPartner={{
        company: "Компания",
        manager: "",
        phone: "",
        messenger: "",
        email: "",
        site: "",
        address: "",
        note: "",
        logo: "",
      }}
    />,
  );

  await waitFor(() =>
    expect(document.querySelector(".door-offer h1")?.textContent).toBe("Коммерческое предложение"),
  );

  const root = document.querySelector('[data-testid="door-offer-page"]');
  if (!root) throw new Error("door-offer-page missing");
  return root.outerHTML;
}

async function expectTypeLabelSingleLine(page: import("playwright").Page): Promise<void> {
  const lineRects = await page.evaluate(() => {
    const td = document.querySelector<HTMLElement>(".door-offer .openings-table tbody td:nth-child(2)");
    if (!td) return null;
    const walker = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
    let typeNode: Text | null = null;
    while (walker.nextNode()) {
      const t = walker.currentNode as Text;
      if (t.textContent?.includes("Межкомнатная")) {
        typeNode = t;
        break;
      }
    }
    if (!typeNode) return null;
    const range = document.createRange();
    range.selectNodeContents(typeNode);
    return range.getClientRects().length;
  });
  expect(lineRects).toBe(1);
}

async function prepareCabinetPrint(page: import("playwright").Page): Promise<void> {
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
}

async function expectFooterPinnedToBottom(page: import("playwright").Page): Promise<void> {
  const layout = await page.evaluate(() => {
    const pageEl = document.querySelector<HTMLElement>("#door-offer-print .page");
    const ct = document.querySelector<HTMLElement>("#door-offer-print .ct");
    const tot = document.querySelector<HTMLElement>("#door-offer-print .tot");
    if (!pageEl || !ct || !tot) return null;
    const p = pageEl.getBoundingClientRect();
    const c = ct.getBoundingClientRect();
    const t = tot.getBoundingClientRect();
    return { bottomPadPx: p.bottom - c.bottom, pinGapPx: c.top - t.bottom };
  });
  expect(layout).toBeTruthy();
  if (!layout) throw new Error("print page layout missing");
  expect(layout.bottomPadPx).toBeGreaterThanOrEqual(0);
  expect(layout.bottomPadPx).toBeLessThan(40);
  expect(layout.pinGapPx).toBeGreaterThan(8);
}

async function expectIsolatedPrintSheet(page: import("playwright").Page): Promise<void> {
  const printText = await page.evaluate(
    () => document.getElementById("door-offer-print")?.innerText ?? "",
  );
  expect(printText).toContain("Коммерческое предложение");
  expect(printText).not.toContain("Меню кабинета");
  expect(printText).not.toContain("Шапка кабинета");
  expect(printText).not.toContain("Нижнее меню");
  expect(printText).toContain("Межкомнатная");
  expect(printText).toContain("Как с нами связаться");
  expect(
    await page.evaluate(() => document.documentElement.classList.contains("door-offer-printing")),
  ).toBe(true);
  await expectFooterPinnedToBottom(page);
}

describe("door calculator D-5 offer print (Playwright)", () => {
  let browser: Browser;
  let bundleJs = "";
  let artifactDir = "";
  let removeArtifactDir = false;

  beforeAll(async () => {
    artifactDir = resolveArtifactDir();
    removeArtifactDir = !process.env.DOOR_OFFER_D5_SNAP_DIR?.trim();
    const require = createRequire(import.meta.url);
    const esbuildBin = require.resolve("esbuild/bin/esbuild");
    const outFile = path.join(os.tmpdir(), `door-offer-print-bundle-${process.pid}.js`);
    execSync(
      [
        esbuildBin,
        path.join(process.cwd(), "src/lib/door-calculator/offer-print.ts"),
        "--bundle",
        "--platform=browser",
        "--format=iife",
        "--global-name=DoorOfferPrint",
        `--outfile=${outFile}`,
        `--alias:@=${path.join(process.cwd(), "src")}`,
      ].join(" "),
      { cwd: process.cwd(), stdio: "pipe" },
    );
    bundleJs = readFileSync(outFile, "utf8");
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    if (removeArtifactDir && artifactDir) {
      rmSync(artifactDir, { recursive: true, force: true });
    }
  });

  afterEach(() => {
    cleanup();
  });

  for (const vp of VIEWPORTS) {
    it(`cabinet browser print PDF one A4 page @ ${vp.label}px (no button)`, async () => {
      const inner = await mountOfferHtml();
      const htmlPath = path.join(artifactDir, `d5-offer-${vp.label}.html`);
      writeFileSync(htmlPath, cabinetOfferHtml(inner, "light", bundleJs));

      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.goto(`file://${htmlPath}`);
      await page.screenshot({
        path: path.join(artifactDir, `d5-offer-screen-${vp.label}.png`),
        fullPage: false,
      });

      if (vp.width >= 900) {
        await expectTypeLabelSingleLine(page);
      }

      await prepareCabinetPrint(page);
      await expectIsolatedPrintSheet(page);

      const pdfPath = path.join(artifactDir, `d5-offer-browser-${vp.label}.pdf`);
      const pdfBuffer = await page.pdf({
        path: pdfPath,
        format: "A4",
        printBackground: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
      });
      expect(pdfPageCount(Buffer.from(pdfBuffer))).toBe(1);

      await page.emulateMedia({ media: "screen" });
      await page.close();
    });

    it(`cabinet PDF one A4 page @ ${vp.label}px (Save as PDF button)`, async () => {
      const inner = await mountOfferHtml();
      const htmlPath = path.join(artifactDir, `d5-offer-btn-${vp.label}.html`);
      writeFileSync(htmlPath, cabinetOfferHtml(inner, "light", bundleJs));

      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      await page.goto(`file://${htmlPath}`);

      await page.evaluate(() => {
        window.print = () => {
          window.dispatchEvent(new Event("beforeprint"));
        };
      });
      await page.getByRole("button", { name: /Сохранить как PDF/i }).click();
      await page.emulateMedia({ media: "print" });
      await expectIsolatedPrintSheet(page);

      const pdfPath = path.join(artifactDir, `d5-offer-${vp.label}.pdf`);
      const pdfBuffer = await page.pdf({
        path: pdfPath,
        format: "A4",
        printBackground: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
      });
      expect(pdfPageCount(Buffer.from(pdfBuffer))).toBe(1);

      await page.evaluate(() => {
        DoorOfferPrint.unmountDoorOfferPrintRoot();
      });
      await page.emulateMedia({ media: "screen" });
      await page.close();
    });
  }
});