// @vitest-environment node
/**
 * Права сотрудника-ведущего на контракте DETAIL_FIXTURE_ACTIVE: три набора флагов.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectCard } from "@/components/repair-projects/RepairProjectCard";
import { RepairProjectDetailTabs } from "@/components/repair-projects/detail/RepairProjectDetailTabs";
import { RepairProjectRoutePlanFact } from "@/components/repair-projects/detail/RepairProjectRoutePlanFact";
import { DETAIL_FIXTURE_ACTIVE, NAVIGATOR_FIXTURE_STAGE_TASKS } from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import type { RepairProjectCard as RepairProjectCardModel } from "@/lib/repair-projects/types";
import {
  repairProjectShowCalcsTab,
  repairProjectShowMoneyTab,
} from "@/lib/repair-projects/repair-project-viewer-rights";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const ARTIFACT_DIR = path.join(tmpdir(), "staff-rights-hide-money");

type Scenario = {
  id: string;
  viewer: RepairProjectViewer;
  card: RepairProjectCardModel;
};

function listCard(flags: Pick<RepairProjectCardModel, "canSeeMoney" | "canViewQuotes">): RepairProjectCardModel {
  return {
    id: "pr-staff-flags",
    name: "Квартира 60 м² · Краснодар",
    state: "active",
    scope: "whole",
    viewerRole: "lead",
    roleLabel: "Веду порученный проект",
    leadName: null,
    customerTitle: "Иван Петров",
    currentStage: { id: "s1", name: "Инженерия", index: 2, total: 8 },
    progress: 24,
    total: 1_200_000,
    totalKind: "calcs",
    estimateRange: null,
    finishDate: "2027-06-01",
    finishLabel: null,
    doneAt: null,
    myMoves: 1,
    plan: 900_000,
    spent: 120_000,
    ...flags,
  };
}

const SCENARIOS: Scenario[] = [
  {
    id: "all",
    viewer: { ...DETAIL_FIXTURE_ACTIVE.viewer, canSeeMoney: true, canViewQuotes: true },
    card: listCard({ canSeeMoney: true, canViewQuotes: true }),
  },
  {
    id: "no-money-quotes",
    viewer: { ...DETAIL_FIXTURE_ACTIVE.viewer, canSeeMoney: false, canViewQuotes: true },
    card: listCard({ canSeeMoney: false, canViewQuotes: true }),
  },
  {
    id: "no-money-no-quotes",
    viewer: { ...DETAIL_FIXTURE_ACTIVE.viewer, canSeeMoney: false, canViewQuotes: false },
    card: listCard({ canSeeMoney: false, canViewQuotes: false }),
  },
];

function detailWithViewer(viewer: RepairProjectViewer): RepairProjectDetailResponse {
  return {
    viewer,
    r: {
      ...DETAIL_FIXTURE_ACTIVE.r,
      state: "active",
      planFactTotal: { plan: 900_000, spent: 120_000 },
    },
  };
}

function scenarioMarkup(scenario: Scenario): string {
  const detail = detailWithViewer(scenario.viewer);
  const tabs = renderToStaticMarkup(
    createElement(RepairProjectDetailTabs, {
      tab: "overview",
      onTab: () => {},
      showCalcs: repairProjectShowCalcsTab(detail.viewer),
      showMoney: repairProjectShowMoneyTab(detail.viewer),
      showPurchases: true,
    }),
  );
  const planFact = renderToStaticMarkup(
    createElement(RepairProjectRoutePlanFact, {
      projectId: detail.r.id,
      r: detail.r,
      viewer: detail.viewer,
      navigator: NAVIGATOR_FIXTURE_STAGE_TASKS,
    }),
  );
  const card = renderToStaticMarkup(createElement(RepairProjectCard, { project: scenario.card }));
  return `<div class="stack rt-section" data-testid="staff-rights-fixture" data-scenario="${scenario.id}">
${tabs}
<div class="stack rt-tabbody">${planFact}</div>
<section data-testid="staff-rights-list"><h3 style="margin:16px 0 8px;font-size:14px">Список проектов</h3>${card}</section>
</div>`;
}

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope">${body}</body></html>`;
}

describe("staff rights hide money layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    mkdirSync(ARTIFACT_DIR, { recursive: true });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const scenario of SCENARIOS) {
    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        it(`${scenario.id} ${vp.label}px ${theme}`, async () => {
          const html = buildHtml(scenarioMarkup(scenario), theme);
          const htmlPath = path.join(
            ARTIFACT_DIR,
            `staff-rights-${scenario.id}-${vp.label}-${theme}.html`,
          );
          writeFileSync(htmlPath, html, "utf8");
          const page = await browser.newPage();
          await page.setViewportSize({ width: vp.width, height: 900 });
          await page.goto(`file://${htmlPath}`);
          const labels = await page.locator('[role="tab"]').allTextContents();
          if (scenario.viewer.canViewQuotes) {
            expect(labels.some((l) => l.includes("Расчёты"))).toBe(true);
          } else {
            expect(labels.some((l) => l.includes("Расчёты"))).toBe(false);
            expect(await page.locator(".rt-rr-sum strong").count()).toBe(0);
          }
          if (scenario.viewer.canSeeMoney) {
            expect(labels.some((l) => l.includes("Деньги"))).toBe(true);
            expect(await page.getByTestId("rt-planfact").count()).toBeGreaterThan(0);
          } else {
            expect(labels.some((l) => l.includes("Деньги"))).toBe(false);
            expect(await page.getByTestId("rt-planfact").count()).toBe(0);
          }
          if (scenario.viewer.canViewQuotes) {
            expect(await page.locator(".rt-rr-sum").count()).toBeGreaterThan(0);
          }
          await page.screenshot({
            path: path.join(ARTIFACT_DIR, `staff-rights-${scenario.id}-${vp.label}-${theme}.png`),
            fullPage: true,
          });
          await page.close();
        });
      }
    }
  }
});