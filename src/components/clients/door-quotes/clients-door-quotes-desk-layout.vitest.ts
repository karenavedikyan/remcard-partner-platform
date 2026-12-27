// @vitest-environment node
/**
 * Playwright layout: пять вкладок «Клиенты» @ 390 / 1386, light/dark.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { StoreClientsDeskTabs } from "@/components/clients/direction/StoreClientsDeskTabs";
import deskCss from "@/components/clients/material-requests/store-material-requests.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function moduleCssWithHashes(fileCss: string, mod: Record<string, string>): string {
  const map: Record<string, string> = {};
  for (const match of fileCss.matchAll(/\.([A-Za-z][\w]*)/g)) {
    const local = match[1]!;
    const hashed = mod[local];
    if (typeof hashed === "string") map[local] = hashed;
  }
  let out = fileCss;
  for (const key of Object.keys(map).sort((a, b) => b.length - a.length)) {
    out = out.replaceAll(`.${key}`, `.${map[key]}`);
  }
  return out;
}

const DESK_SCOPE = moduleCssWithHashes(
  readFileSync(
    path.join(process.cwd(), "src/components/clients/material-requests/store-material-requests.module.css"),
    "utf8",
  ),
  deskCss as Record<string, string>,
);

function htmlShell(body: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${GLOBALS_CSS}
${DESK_SCOPE}
html,body{margin:0;min-height:100%;background:var(--bg,#f6f5f3);padding:16px;box-sizing:border-box}
*,*::before,*::after{box-sizing:border-box}
</style></head><body>${body}</body></html>`;
}

describe("clients desk five tabs layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  it("five desk tabs fit without horizontal overflow", async () => {
    const body = renderToStaticMarkup(
      createElement(StoreClientsDeskTabs, {
        active: "quotes",
        onChange: () => {},
        tabs: [
          { id: "appeals", label: "Обращения", count: 1 },
          { id: "quotes", label: "Просчёты" },
          { id: "orders", label: "Заказы" },
          { id: "requests", label: "Заявки", count: 2 },
          { id: "partners", label: "У партнёров" },
        ],
      }),
    );
    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(htmlShell(body, theme));
        const overflow = await page.evaluate(() => {
          const el = document.documentElement;
          return el.scrollWidth > el.clientWidth + 1;
        });
        expect(overflow, `${vp.label} ${theme}`).toBe(false);
        await page.close();
      }
    }
  });
});