/**
 * Geometry vs прототип (раздел 7 ТЗ): диалог, описание шага, шапка плана.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Browser } from "playwright";
import { describe, expect, it } from "vitest";

const cssPath = path.join(
  __dirname,
  "..",
  "repair-projects.global.css",
);

const VIEWPORTS = [
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 900, label: "1386" },
] as const;

function buildFixtureHtml(cssText: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html>
<html lang="ru"${themeAttr}><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
:root {
  --line: #e6e2dd; --radius: 16px; --surface: #fff; --ink: #1a1a1a; --muted: #5c5c5c;
  --accent: #c41e24; --primary: #c41e24; --primary-fg: #fff; --good: #1a8f4a;
  --offset: #f4f2ef; --tint: #fdf5f5; --text-xs: 0.75rem; --text-sm: 0.875rem; --text-base: 1rem;
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s5: 20px; --s6: 24px;
}
[data-theme="dark"] {
  --line: #333; --surface: #1c1c1c; --ink: #f2f2f2; --muted: #a8a8a8;
  --offset: #252525; --tint: #2a1f1f;
}
body { margin: 0; font-family: Manrope, system-ui, sans-serif; background: var(--offset); }
.wrap { max-width: 980px; margin: 0 auto; padding: 16px; }
</style>
<style>${cssText}</style>
</head><body>
<div class="wrap" id="cabinet">
  <div class="rt-tasks-head" data-testid="rt-tasks-head">
    <span>4 подэтапа · 3 из 18 задач</span>
    <span>План по задачам: <strong id="plan-sum">18&nbsp;000 ₽</strong></span>
  </div>
  <details class="rt-step" open>
    <summary><span class="rt-step-title"><strong>L2</strong></span></summary>
    <div class="rt-step-body">
      <p class="rt-step-desc" id="step-desc">Схема разводки, электрощит, штробление, прокладка кабеля</p>
      <div class="rt-task" id="task-row">
        <input type="checkbox" />
        <span><strong id="task-title">Штробление стен</strong><small>до 05.12 · план 18&nbsp;000 ₽</small></span>
        <button type="button" class="btn icon ghost rt-task-more" aria-label="План">…</button>
      </div>
    </div>
  </details>
</div>
<div class="rt-dialog-backdrop" id="backdrop">
  <div class="rt-dialog rt-dialog-sheet" id="dialog" role="dialog">
    <header class="rt-dialog-head row between"><h2>План по задаче</h2></header>
    <div class="rt-dialog-body"><p>Тело</p></div>
  </div>
</div>
</body></html>`;
}

async function measure(
  browser: Browser,
  viewport: (typeof VIEWPORTS)[number],
  theme: "light" | "dark",
) {
  const css = readFileSync(cssPath, "utf8");
  const page = await browser.newPage();
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.setContent(buildFixtureHtml(css, theme), { waitUntil: "load" });
  const metrics = await page.evaluate(() => {
    const dialog = document.getElementById("dialog");
    const backdrop = document.getElementById("backdrop");
    const desc = document.getElementById("step-desc");
    const taskTitle = document.getElementById("task-title");
    const plan = document.getElementById("plan-sum");
    const rect = (el: HTMLElement | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        width: r.width,
        clientWidth: el.clientWidth,
        height: r.height,
        left: r.left,
        top: r.top,
      };
    };
    const cs = (el: HTMLElement | null, prop: string) =>
      el ? getComputedStyle(el).getPropertyValue(prop) : "";
    return {
      dialog: rect(dialog),
      backdropPadding: cs(backdrop, "padding"),
      desc: rect(desc),
      descMaxWidth: cs(desc, "max-width"),
      taskTitle: rect(taskTitle),
      planText: plan?.textContent?.replace(/\u00a0/g, " ") ?? "",
    };
  });
  await page.close();
  return { viewport: viewport.label, theme, ...metrics };
}

describe("repair project stage geometry", () => {
  it("matches prototype dialog, plan sum, and step description width", async () => {
    const browser = await chromium.launch();
    try {
      const rows = [];
      for (const vp of VIEWPORTS) {
        for (const theme of ["light", "dark"] as const) {
          rows.push(await measure(browser, vp, theme));
        }
      }
      for (const row of rows) {
        expect(row.backdropPadding.trim()).toBe("19px");
        const dialogCssWidth = row.dialog?.clientWidth ?? row.dialog?.width ?? 0;
        if (row.viewport === "1386") {
          expect(dialogCssWidth).toBeLessThanOrEqual(520);
          expect(dialogCssWidth).toBeGreaterThan(480);
          expect(row.desc?.width ?? 0).toBeLessThanOrEqual(598.5);
        } else {
          expect(dialogCssWidth).toBeLessThanOrEqual(352);
        }
        expect(row.planText).toMatch(/18\s000 ₽/);
        expect(row.planText).not.toMatch(/тыс/);
      }
      if (process.env.VITEST_REPORT_GEOMETRY === "1") {
        // eslint-disable-next-line no-console
        console.log(JSON.stringify(rows, null, 2));
      }
    } finally {
      await browser.close();
    }
  }, 60_000);
});