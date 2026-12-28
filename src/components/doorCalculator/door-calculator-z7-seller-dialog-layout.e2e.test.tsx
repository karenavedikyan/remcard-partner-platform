/**
 * @vitest-environment jsdom
 * З-7: окно «Заявка продавцу» @ 360 / 1386, light/dark (playwright).
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const COPY_CSS = readFileSync(
  path.join(process.cwd(), "src/components/ui/CopyButton.module.css"),
  "utf8",
);

const VIEWPORTS = [
  { width: 360, height: 800, label: "360" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

function resolveArtifactDir(): string {
  const fromEnv = process.env.DOOR_CALC_Z7_SNAP_DIR?.trim();
  if (fromEnv) {
    mkdirSync(fromEnv, { recursive: true });
    return fromEnv;
  }
  return mkdtempSync(path.join(os.tmpdir(), "door-calc-z7-seller-"));
}

function sellerDialogHtml(): string {
  return `<div class="door-wizard ctx-lk embedded-in-cabinet">
<dialog open class="dw-quote-dialog dw-seller-dialog" data-testid="door-purchase-seller-dialog">
<form method="dialog" class="stack ch-dialog" onsubmit="return false">
<h2 class="dw-seller-dialog__title">Заявка продавцу</h2>
<p class="ch-dsum">Двери и проёмы · позиций: 4</p>
<label class="f or-f"><span>Продавец</span><input placeholder="Магазин или компания" value="Оптовик" /></label>
<p class="dw-seller-dialog__lock">Продавец увидит позиции и количество. Цены и прибыль остаются у вас.</p>
<div class="ch-dfoot door-purchase-seller-actions">
<button type="button" class="btn btn--ghost" data-testid="door-purchase-open-draft">Открыть заявку</button>
<button type="button" class="btn btn--primary door-purchase-copy-link" data-testid="door-purchase-copy-link">Скопировать ссылку</button>
</div>
</form>
</dialog>
</div>`;
}

function pageHtml(theme: (typeof THEMES)[number], inner: string): string {
  return `<!DOCTYPE html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style><style>${COPY_CSS}</style></head>
<body style="margin:0;background:var(--bg)">${inner}</body></html>`;
}

describe("door calculator Z-7 seller dialog layout (playwright)", () => {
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

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      it(`copy link primary button readable @ ${vp.label}px ${theme}`, async () => {
        const file = path.join(artifactDir, `z7-seller-dialog-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(theme, sellerDialogHtml()));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        const png = path.join(artifactDir, `z7-seller-dialog-${vp.label}-${theme}.png`);
        await page.locator("[data-testid=door-purchase-seller-dialog]").screenshot({ path: png });

        const styles = await page.evaluate(() => {
          const copy = document.querySelector<HTMLElement>("[data-testid=door-purchase-copy-link]");
          const open = document.querySelector<HTMLElement>("[data-testid=door-purchase-open-draft]");
          if (!copy || !open) return null;
          const cs = (el: HTMLElement) => getComputedStyle(el);
          return {
            copyBg: cs(copy).backgroundColor,
            copyColor: cs(copy).color,
            openBg: cs(open).backgroundColor,
            ratio: (() => {
              const bg = cs(copy).backgroundColor;
              const fg = cs(copy).color;
              return { bg, fg };
            })(),
          };
        });
        expect(styles).toBeTruthy();
        if (!styles) throw new Error("buttons missing");
        expect(styles.copyBg).not.toBe(styles.openBg);
        expect(styles.copyColor).not.toBe("rgba(0, 0, 0, 0)");

        await page.hover("[data-testid=door-purchase-copy-link]");
        const hoverColor = await page.evaluate(() => {
          const copy = document.querySelector<HTMLElement>("[data-testid=door-purchase-copy-link]");
          return copy ? getComputedStyle(copy).color : "";
        });
        expect(hoverColor).not.toBe("");

        await page.close();
      });
    }
  }
});