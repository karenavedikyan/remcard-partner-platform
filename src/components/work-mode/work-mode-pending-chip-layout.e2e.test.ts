/**
 * Playwright: ширина pending-чипа по содержимому и ограничение длинного названия.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const WM_CSS = readFileSync(
  path.join(import.meta.dirname, "work-mode.module.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const HOST_WIDTH = 358;

function pendingChipFixture(title: string): string {
  const label = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  return `
<div class="wm" style="width:${HOST_WIDTH}px;max-width:100%;box-sizing:border-box">
  <div class="wmKinds">
    <div class="wmChips">
      <label class="wmChip" data-wm-pending data-testid="pending-chip">
        <input type="checkbox" checked />
        <span class="wmChipLabelRow">
          <span class="wmChipTitle">${label}</span>
          <small class="wmChipPending" data-testid="pending-badge">на проверке</small>
        </span>
      </label>
      <label class="wmChip" data-wm-chip="tiles">
        <input type="checkbox" />
        <span>Плитка</span>
      </label>
    </div>
  </div>
</div>`;
}

function buildPageHtml(body: string): string {
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style>
<style>${WM_CSS}</style>
</head><body style="margin:0;padding:16px;box-sizing:border-box">${body}</body></html>`;
}

function writeTempHtml(name: string, html: string): { dir: string; file: string } {
  const dir = mkdtempSync(path.join(tmpdir(), "wm-chip-e2e-"));
  const file = path.join(dir, `${name}.html`);
  writeFileSync(file, html, "utf8");
  return { dir, file };
}

describe("work-mode pending chip layout (playwright)", () => {
  let browser: Browser;
  const tempDirs: string[] = [];

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser.close();
    for (const dir of tempDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  async function openFixture(page: Page, title: string, viewportWidth: number) {
    const { dir, file } = writeTempHtml(`chip-${viewportWidth}-${title.length}`, buildPageHtml(pendingChipFixture(title)));
    tempDirs.push(dir);
    await page.setViewportSize({ width: viewportWidth, height: 800 });
    await page.goto(`file://${file}`);
    await page.waitForSelector('[data-testid="pending-chip"]');
  }

  for (const vp of VIEWPORTS) {
    it(`short pending chip stays under 260px at ${vp.label}px`, async () => {
      const page = await browser.newPage();
      await openFixture(page, "Монтаж перегородок", vp.width);
      const chipWidth = await page.locator('[data-testid="pending-chip"]').evaluate((el) => {
        return (el as HTMLElement).getBoundingClientRect().width;
      });
      expect(chipWidth).toBeLessThan(260);
      await page.close();
    });
  }

  for (const vp of VIEWPORTS) {
    it(`long pending chip fits container without horizontal scroll at ${vp.label}px`, async () => {
      const page = await browser.newPage();
      const longTitle = "А".repeat(80);
      await openFixture(page, longTitle, vp.width);
      const metrics = await page.evaluate(() => {
        const chip = document.querySelector('[data-testid="pending-chip"]') as HTMLElement;
        const container = chip.parentElement as HTMLElement;
        return {
          chipWidth: chip.getBoundingClientRect().width,
          containerWidth: container.getBoundingClientRect().width,
          docScroll: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(metrics.chipWidth).toBeLessThanOrEqual(metrics.containerWidth + 1);
      expect(metrics.docScroll).toBeLessThanOrEqual(metrics.innerWidth + 1);
      await page.close();
    });
  }
});