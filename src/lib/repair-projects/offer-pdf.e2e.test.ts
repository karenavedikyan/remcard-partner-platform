/**
 * PDF КП: логотип, имена файлов, разбиение страниц, логотип через BFF при 307 без CORS.
 */
import { execSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RepairProjectOfferSheetView } from "@/components/repair-projects/offer/RepairProjectOfferSheet";
import { BACKEND_GET_OFFER_WIRE_DRAFT } from "@/lib/repair-projects/backend-draft-wire.fixtures";
import type { RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";

const ARTIFACT_DIR = "/opt/cursor/artifacts/offer-pdf-e2e";
const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const PNG_RED = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQw0AEYBxVSF+FAP5eD/lWf8NYAAAAAElFTkSuQmCC",
  "base64",
);

let bundleJs = "";
let browser: Browser;
let server: Server;
let assetServer: Server;
let baseUrl = "";
let assetBaseUrl = "";

function longBreakdown(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `stage-${i + 1}`,
    title: `Этап ${i + 1}: отделочные работы`,
    total: 120_000 + i * 1000,
    work: 80_000,
    material: 40_000,
    days: 3 + (i % 4),
  }));
}

function sheetHtml(opts: {
  logoUrl: string;
  breakdown: RepairProjectOfferSheet["estimate"]["breakdown"];
  projectName: string;
  number: string;
}): string {
  const sheet: RepairProjectOfferSheet = {
    ...BACKEND_GET_OFFER_WIRE_DRAFT.sheet,
    number: opts.number,
    showLogo: true,
    logoUrl: opts.logoUrl,
    estimate: {
      ...BACKEND_GET_OFFER_WIRE_DRAFT.sheet.estimate,
      breakdown: opts.breakdown,
      dmin: opts.breakdown.reduce((s, r) => s + r.days, 0),
      dmax: opts.breakdown.reduce((s, r) => s + r.days, 0) + 5,
    },
  };
  const body = renderToStaticMarkup(
    createElement(
      "div",
      { className: "rt-offer-sheet", style: { width: 980 } },
      createElement(RepairProjectOfferSheetView, {
        sheet,
        partnerName: "Исполнитель",
        projectName: opts.projectName,
        objectSummary: "Квартира, 64 м²",
        address: "Краснодар",
        partnerPageLabel: "remcard.ru/pro/partners",
      }),
    ),
  );
  return `<!DOCTYPE html><html lang="ru" data-theme="dark"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope rt-worker-public">${body}
<script>${bundleJs}</script>
</body></html>`;
}

async function fetchAssetLogoBuffer(): Promise<Buffer> {
  const res = await fetch(`${assetBaseUrl}/api/files/repair-offer-logos/cors-e2e`, {
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`asset fetch ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function pdfPageCount(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const named = text.match(/\/Type\s*\/Pages[^]*?\/Count\s+(\d+)/);
  if (named) return Number(named[1]);
  const hits = text.match(/\/Type\s*\/Page\b/g);
  return hits?.length ?? 0;
}

function pdftotextPages(pdfPath: string, pages: number): string[] {
  const out: string[] = [];
  for (let p = 1; p <= pages; p++) {
    try {
      out.push(
        execSync(`pdftotext -f ${p} -l ${p} -layout ${JSON.stringify(pdfPath)} -`, {
          encoding: "utf8",
        }).trim(),
      );
    } catch {
      out.push("");
    }
  }
  return out;
}

function pdftoppm(pdfPath: string, prefix: string) {
  execSync(`pdftoppm -png -r 120 ${JSON.stringify(pdfPath)} ${JSON.stringify(prefix)}`, {
    stdio: "pipe",
  });
}

type PdfBuildResult = {
  filename: string;
  pdfBytes: number;
  pdfPages: number;
  texts: string[];
  pngPaths: string[];
  sliceMeta: {
    bounds: number[];
    pageHeightDom: number;
    sheetHeightDom: number;
    sheetWidthDom: number;
  };
};

async function buildPdfOnPage(
  page: import("playwright").Page,
  number: string,
  label: string,
): Promise<PdfBuildResult> {
  const payload = await page.evaluate(async (sheetNumber) => {
    const host = document.querySelector(".rt-offer-sheet");
    const w = window as unknown as {
      RtOfferPdf: {
        buildOfferSheetPdfBlob: (el: HTMLElement | null) => Promise<Blob>;
        offerPdfDownloadFilename: (n: string) => string;
        measureOfferPdfAvoidBlocks: (el: HTMLElement) => Array<{ top: number; bottom: number }>;
        computeOfferPdfSliceBounds: (
          total: number,
          pageH: number,
          blocks: Array<{ top: number; bottom: number }>,
        ) => number[];
      };
    };
    const domSheet = document.querySelector(".rt-offer-sheet article.rt-kp") as HTMLElement | null;
    const rect = domSheet?.getBoundingClientRect();
    const sheetHeightDom = rect?.height ?? 0;
    const sheetWidthDom = rect?.width ?? 0;
    const pageHeightDom = sheetWidthDom * (275 / 184);
    const blocks = domSheet ? w.RtOfferPdf.measureOfferPdfAvoidBlocks(domSheet) : [];
    const bounds = w.RtOfferPdf.computeOfferPdfSliceBounds(
      sheetHeightDom,
      pageHeightDom,
      blocks,
    );
    const blob = await w.RtOfferPdf.buildOfferSheetPdfBlob(host as HTMLElement);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return {
      filename: w.RtOfferPdf.offerPdfDownloadFilename(sheetNumber),
      bytes: Array.from(bytes),
      sliceMeta: { bounds, pageHeightDom, sheetHeightDom, sheetWidthDom },
    };
  }, number);

  mkdirSync(ARTIFACT_DIR, { recursive: true });
  const pdfPath = path.join(ARTIFACT_DIR, `${label}.pdf`);
  const pdfBuffer = Buffer.from(payload.bytes);
  writeFileSync(pdfPath, pdfBuffer);
  const pages = pdfPageCount(pdfBuffer);
  const texts = pdftotextPages(pdfPath, pages);
  const ppmPrefix = path.join(ARTIFACT_DIR, label);
  pdftoppm(pdfPath, ppmPrefix);
  const pngPaths = readdirSync(ARTIFACT_DIR)
    .filter((f) => f.startsWith(`${label}-`) && f.endsWith(".png"))
    .map((f) => path.join(ARTIFACT_DIR, f))
    .sort();

  return {
    filename: payload.filename,
    pdfBytes: pdfBuffer.length,
    pdfPages: pages,
    texts,
    pngPaths,
    sliceMeta: payload.sliceMeta,
  };
}

describe("offer PDF download (playwright)", () => {
  beforeAll(async () => {
    mkdirSync(ARTIFACT_DIR, { recursive: true });
    const outFile = path.join(os.tmpdir(), `offer-pdf-bundle-${process.pid}.js`);
    const entry = path.join(process.cwd(), "src/lib/repair-projects/offer-pdf.browser-entry.ts");
    execSync(
      [
        "pnpm",
        "dlx",
        "esbuild@0.25.12",
        entry,
        "--bundle",
        "--platform=browser",
        "--format=iife",
        "--global-name=RtOfferPdf",
        `--outfile=${outFile}`,
        `--alias:@=${path.join(process.cwd(), "src")}`,
      ].join(" "),
      { cwd: process.cwd(), stdio: "pipe" },
    );
    bundleJs = readFileSync(outFile, "utf8");

    assetServer = createServer((req, res) => {
      if (req.url === "/secret-logo.png") {
        res.writeHead(200, { "Content-Type": "image/png" });
        res.end(PNG_RED);
        return;
      }
      if (req.url === "/api/files/repair-offer-logos/cors-e2e") {
        res.writeHead(307, { Location: `${assetBaseUrl}/secret-logo.png` });
        res.end();
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise<void>((resolve) => {
      assetServer.listen(0, "127.0.0.1", () => {
        const addr = assetServer.address();
        if (addr && typeof addr === "object") assetBaseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    server = createServer(async (req, res) => {
      if (req.url?.startsWith("/api/remcard/api/files/repair-offer-logos/")) {
        try {
          const body = await fetchAssetLogoBuffer();
          res.writeHead(200, {
            "Content-Type": "image/png",
            "Cache-Control": "no-store",
          });
          res.end(body);
        } catch {
          res.writeHead(502);
          res.end();
        }
        return;
      }
      const route = new URL(req.url ?? "/", baseUrl || "http://127.0.0.1").pathname;
      if (route === "/short") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          sheetHtml({
            logoUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
            breakdown: [],
            projectName: "Квартира, 0 этапов",
            number: "КП-E2E-501",
          }),
        );
        return;
      }
      if (route === "/long") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          sheetHtml({
            logoUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
            breakdown: longBreakdown(14),
            projectName: "Квартира, 14 этапов",
            number: "КП-E2E-LONG",
          }),
        );
        return;
      }
      if (route === "/logo-307") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          sheetHtml({
            logoUrl: `${assetBaseUrl}/api/files/repair-offer-logos/cors-e2e`,
            breakdown: [],
            projectName: "Квартира, логотип 307",
            number: "КП-E2E-307",
          }),
        );
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        if (addr && typeof addr === "object") baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    await new Promise<void>((resolve) => assetServer?.close(() => resolve()));
  });

  it("builds PDF with 501×501 logo in 52×52 and correct filename", async () => {
    const context = await browser.newContext();
    const page = await context.newPage({ viewport: { width: 1100, height: 1400 } });
    await page.goto(`${baseUrl}/short`, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 501;
      canvas.height = 501;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#bb3035";
      ctx.fillRect(0, 0, 501, 501);
      const url = canvas.toDataURL("image/png");
      const img = document.querySelector(".rt-kp-logo.is-file img");
      if (img instanceof HTMLImageElement) img.src = url;
    });
    await page.waitForFunction(() => {
      const img = document.querySelector(".rt-kp-logo.is-file img");
      return img instanceof HTMLImageElement && img.naturalWidth === 501;
    });
    const logoBox = await page.evaluate(() => {
      const el = document.querySelector(".rt-kp-logo.is-file");
      const r = el?.getBoundingClientRect();
      return r ? { width: r.width, height: r.height } : null;
    });
    expect(logoBox!.width).toBeGreaterThanOrEqual(51);
    expect(logoBox!.width).toBeLessThanOrEqual(53);

    const built = await buildPdfOnPage(page, "КП-E2E-501", "kp-short-logo");
    expect(built.filename).toBe("КП-E2E-501.pdf");
    expect(built.pdfPages).toBe(1);

    await context.close();
    console.log(JSON.stringify({ logoBox, built: { ...built, pngPaths: built.pngPaths } }));
  });

  it("short sheet fits on one A4 page with clean slice bounds", async () => {
    const page = await browser.newPage({ viewport: { width: 1100, height: 2000 } });
    await page.goto(`${baseUrl}/short`, { waitUntil: "networkidle" });
    const built = await buildPdfOnPage(page, "КП-E2E-501", "kp-short-pages");
    expect(built.pdfPages).toBe(1);
    const sliceHeights = built.sliceMeta.bounds.slice(1).map((b, i) => b - built.sliceMeta.bounds[i]!);
    const minSlice = Math.min(...sliceHeights);
    expect(minSlice / built.sliceMeta.pageHeightDom).toBeGreaterThan(0.5);
    await page.close();
    console.log(JSON.stringify({ short: built }));
  });

  it("long sheet splits on block bounds without tiny trailing page strip", async () => {
    const page = await browser.newPage({ viewport: { width: 1100, height: 2000 } });
    await page.goto(`${baseUrl}/long`, { waitUntil: "networkidle" });
    const built = await buildPdfOnPage(page, "КП-E2E-LONG", "kp-long-pages");
    expect(built.pdfPages).toBeGreaterThanOrEqual(2);
    const heights = built.sliceMeta.bounds
      .slice(1)
      .map((b, i) => b - built.sliceMeta.bounds[i]!);
    const lastH = heights.at(-1)!;
    expect(lastH / built.sliceMeta.pageHeightDom).toBeGreaterThan(0.2);
    await page.close();
    console.log(
      JSON.stringify({
        long: {
          pdfPages: built.pdfPages,
          texts: built.texts,
          pngPaths: built.pngPaths,
          sliceBounds: built.sliceMeta.bounds,
        },
      }),
    );
  });

  it("cannot read cross-origin 307 logo in canvas without CORS (why BFF inline is required)", async () => {
    const page = await browser.newPage();
    await page.goto(`${baseUrl}/short`, { waitUntil: "networkidle" });
    const cannotExport = await page.evaluate(async (assetUrl) => {
      const img = new Image();
      img.src = `${assetUrl}/api/files/repair-offer-logos/cors-e2e`;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("img load failed"));
      });
      const c = document.createElement("canvas");
      c.width = 10;
      c.height = 10;
      const ctx = c.getContext("2d")!;
      try {
        ctx.drawImage(img, 0, 0);
        c.toDataURL();
        return false;
      } catch {
        return true;
      }
    }, assetBaseUrl);
    expect(cannotExport).toBe(true);
    await page.close();
  });

  it("inlines logo through same-origin BFF when asset redirects without CORS", async () => {
    const page = await browser.newPage({ viewport: { width: 1100, height: 1400 } });
    await page.goto(`${baseUrl}/logo-307`, { waitUntil: "networkidle" });
    const inlined = await page.evaluate(async () => {
      const w = window as unknown as {
        RtOfferPdf: {
          inlineRepairOfferLogos: (root: HTMLElement) => Promise<void>;
        };
      };
      const sheet = document.querySelector(".rt-offer-sheet article.rt-kp") as HTMLElement;
      await w.RtOfferPdf.inlineRepairOfferLogos(sheet);
      const img = sheet.querySelector(".rt-kp-logo.is-file img") as HTMLImageElement;
      return img?.src.startsWith("blob:") ?? false;
    });
    expect(inlined).toBe(true);
    const built = await buildPdfOnPage(page, "КП-E2E-307", "kp-logo-307");
    expect(built.pdfPages).toBeGreaterThanOrEqual(1);
    await page.close();
    console.log(JSON.stringify({ logo307: built }));
  });
});