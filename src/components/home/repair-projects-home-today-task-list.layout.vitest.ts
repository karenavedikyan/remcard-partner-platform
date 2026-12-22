// @vitest-environment node
/**
 * Playwright: строка задачи «Сегодня» — иконка и отступ текста на 390 / 1386.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import type { RepairProjectTaskBoardRow } from "@/lib/repair-projects/team-types";
import { RepairProjectsHomeTodayTaskList } from "./RepairProjectsHomeTodayTaskList";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);

const task: RepairProjectTaskBoardRow = {
  taskId: "t1",
  title: "Согласовать этап",
  projectId: "pr-1",
  projectName: "Квартира на Северной",
  stageId: "st1",
  stageName: "Черновая",
  stageL1Id: "L1-0",
  stepLabel: null,
  due: "2026-01-01",
  overdue: false,
  who: null,
  whoMemberId: null,
  done: false,
  skipped: false,
};

function htmlShell(body: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${GLOBALS_CSS}
${RT_CSS}
html,body{margin:0;min-height:100%}
body{background:var(--bg,#f6f5f3);padding:16px;max-width:1200px;margin-inline:auto}
</style></head><body>${body}</body></html>`;
}

function todayMarkup() {
  return renderToStaticMarkup(
    createElement(
      "div",
      { className: "rt-section rt-home", "data-testid": "today-layout-scope" },
      createElement(RepairProjectsHomeTodayTaskList, {
        tasks: [task],
        heading: "Сегодня по проектам",
        headingId: "layout-today",
        sectionTestId: "layout-today-section",
      }),
    ),
  );
}

describe("RepairProjectsHomeTodayTaskList layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  it("keeps task title within 40px of row left edge at 390 and 1386", async () => {
    const body = todayMarkup();
    for (const vp of VIEWPORTS) {
      for (const theme of ["light", "dark"] as const) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(htmlShell(body, theme));
        const action = page.locator(".rt-action").first();
        expect(await action.locator("svg").count()).toBe(1);
        expect(await action.locator(".rt-icon-missing").count()).toBe(0);
        const offset = await action.evaluate((row) => {
          const strong = row.querySelector("strong");
          if (!strong) return Number.POSITIVE_INFINITY;
          const rowRect = row.getBoundingClientRect();
          const textRect = strong.getBoundingClientRect();
          return textRect.left - rowRect.left;
        });
        expect(offset).toBeLessThanOrEqual(40);
        await page.close();
      }
    }
  });
});