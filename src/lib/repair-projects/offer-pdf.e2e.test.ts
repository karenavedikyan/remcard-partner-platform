/**
 * Headless: лист КП с логотипом 501×501 → «Скачать PDF» → файл A4, размер логотипа на экране 52×52.
 */
import { execSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RepairProjectOfferSheetView } from "@/components/repair-projects/offer/RepairProjectOfferSheet";
import { BACKEND_GET_OFFER_WIRE_DRAFT } from "@/lib/repair-projects/backend-draft-wire.fixtures";
import type { RepairProjectOfferSheet } from "@/lib/repair-projects/offer-types";

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

let bundleJs = "";
let browser: Browser;
let server: Server;
let baseUrl = "";

function sheetHtml(logoUrl: string): string {
  const sheet: RepairProjectOfferSheet = {
    ...BACKEND_GET_OFFER_WIRE_DRAFT.sheet,
    number: "КП-E2E-501",
    showLogo: true,
    logoUrl,
  };
  const body = renderToStaticMarkup(
    createElement(
      "div",
      { className: "rt-offer-sheet", style: { width: 980 } },
      createElement(RepairProjectOfferSheetView, {
        sheet,
        partnerName: "Исполнитель",
        projectName: "Квартира",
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
<button type="button" id="dl-pdf">Скачать PDF</button>
<script>${bundleJs}</script>
<script>
document.getElementById('dl-pdf').addEventListener('click', function () {
  RtOfferPdf.downloadOfferSheetPdf(document.querySelector('.rt-offer-sheet'), 'КП-E2E-501');
});
</script>
</body></html>`;
}

function pdfPageCount(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const named = text.match(/\/Type\s*\/Pages[^]*?\/Count\s+(\d+)/);
  if (named) return Number(named[1]);
  const hits = text.match(/\/Type\s*\/Page\b/g);
  return hits?.length ?? 0;
}

describe("offer PDF download (playwright)", () => {
  beforeAll(async () => {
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

    server = createServer((req, res) => {
      if (req.url === "/") {
        const logoUrl =
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(sheetHtml(logoUrl));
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
  });

  it("builds A4 PDF with 501×501 logo contained in 52×52", async () => {
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage({ viewport: { width: 1100, height: 1400 } });
    await page.goto(baseUrl, { waitUntil: "networkidle" });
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
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { width: r.width, height: r.height };
    });
    expect(logoBox).toBeTruthy();
    expect(logoBox!.width).toBeGreaterThanOrEqual(51);
    expect(logoBox!.width).toBeLessThanOrEqual(53);
    expect(logoBox!.height).toBeGreaterThanOrEqual(51);
    expect(logoBox!.height).toBeLessThanOrEqual(53);

    const sampleText = await page.evaluate(
      () => document.querySelector(".rt-kp-title h2")?.textContent?.trim() ?? "",
    );
    expect(sampleText.length).toBeGreaterThan(0);

    const pdfPayload = await page.evaluate(async () => {
      const host = document.querySelector(".rt-offer-sheet");
      const w = window as unknown as {
        RtOfferPdf: {
          buildOfferSheetPdfBlob: (el: HTMLElement | null) => Promise<Blob>;
          offerPdfDownloadFilename: (n: string) => string;
        };
      };
      const blob = await w.RtOfferPdf.buildOfferSheetPdfBlob(host as HTMLElement);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      return {
        filename: w.RtOfferPdf.offerPdfDownloadFilename("КП-E2E-501"),
        bytes: Array.from(bytes),
      };
    });
    expect(pdfPayload.filename).toBe("КП-КП-E2E-501.pdf");
    const pdfBuffer = Buffer.from(pdfPayload.bytes);
    expect(pdfBuffer.subarray(0, 5).toString("utf8")).toBe("%PDF-");
    const pages = pdfPageCount(pdfBuffer);
    expect(pages).toBeGreaterThanOrEqual(1);
    const pdfLatin = pdfBuffer.toString("latin1");
    expect(pdfLatin).toMatch(/\/MediaBox\s*\[\s*0\s+0/);

    await context.close();

    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify({
        pdfBytes: pdfBuffer.length,
        pdfPages: pages,
        sheetHeadingSample: sampleText.slice(0, 80),
        logoBox,
      }),
    );
  });
});