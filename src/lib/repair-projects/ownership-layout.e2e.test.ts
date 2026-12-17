// @vitest-environment node
/**
 * Playwright: знаки «кто делает этап» — карта, вкладка «Этапы», блок «Сейчас» @ 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectRouteMap } from "@/components/repair-projects/detail/RepairProjectRouteMap";
import { RepairProjectRouteNow } from "@/components/repair-projects/detail/RepairProjectRouteNow";
import { RepairProjectStagesTab } from "@/components/repair-projects/detail/RepairProjectStagesTab";
import type { RepairProjectRoute } from "@/lib/repair-projects/detail-types";
import {
  DETAIL_FIXTURE_OWN_SHARED,
  NAVIGATOR_FIXTURE_ROUTE_MAP,
} from "@/lib/repair-projects/detail-fixtures";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div class="rt-section" style="padding:16px">${body}</div></body></html>`;
}

function wrapTabBody(inner: string): string {
  return `<div class="stack rt-tabbody">${inner}</div>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rt-own-"));
  const file = path.join(dir, `${name}.html`);
  writeFileSync(file, html, "utf8");
  return file;
}

async function assertNoOverflow(page: import("playwright").Page) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
}

const ROUTE_FOR_FOREIGN_NOW: RepairProjectRoute = {
  ...DETAIL_FIXTURE_OWN_SHARED.r,
  stages: DETAIL_FIXTURE_OWN_SHARED.r.stages.map((st) => {
    if (st.stageL1Id === "L1-7") return { ...st, status: "done" as const };
    if (st.stageL1Id === "L1-8") return { ...st, status: "active" as const };
    return st;
  }),
};

describe("repair project ownership layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  const mapBody = renderToStaticMarkup(
    createElement(RepairProjectRouteMap, {
      r: DETAIL_FIXTURE_OWN_SHARED.r,
      viewer: DETAIL_FIXTURE_OWN_SHARED.viewer,
      navigator: NAVIGATOR_FIXTURE_ROUTE_MAP,
    }),
  );

  const stagesBody = wrapTabBody(
    renderToStaticMarkup(
      createElement(RepairProjectStagesTab, {
        r: DETAIL_FIXTURE_OWN_SHARED.r,
        viewer: DETAIL_FIXTURE_OWN_SHARED.viewer,
        navigator: NAVIGATOR_FIXTURE_ROUTE_MAP,
      }),
    ),
  );

  const nowBody = wrapTabBody(
    renderToStaticMarkup(
      createElement(RepairProjectRouteNow, {
        r: ROUTE_FOR_FOREIGN_NOW,
        viewer: DETAIL_FIXTURE_OWN_SHARED.viewer,
        navigator: NAVIGATOR_FIXTURE_ROUTE_MAP,
      }),
    ),
  );

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`route map own tags ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`own-map-${vp.label}-${theme}`, buildHtml(mapBody, theme));
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        await assertNoOverflow(page);
        const teamPart = page.locator('[data-testid="rt-track-who"][data-own="mix"] i').first();
        expect(await teamPart.count()).toBe(1);
        const color = await teamPart.evaluate((el) => getComputedStyle(el).color);
        const teamRgb = await page.evaluate(() => {
          const section = document.querySelector(".rt-section");
          if (!section) return "";
          const probe = document.createElement("span");
          probe.style.color = "var(--team)";
          section.appendChild(probe);
          const rgb = getComputedStyle(probe).color;
          probe.remove();
          return rgb;
        });
        expect(color).toBe(teamRgb);
        await page.close();
      });

      it(`stages tab layout ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`own-stages-${vp.label}-${theme}`, buildHtml(stagesBody, theme));
        const page = await browser.newPage({ viewport: { width: vp.width, height: 1400 } });
        await page.goto(`file://${file}`);
        await assertNoOverflow(page);

        const metrics = await page.evaluate(() => {
          const tabbody = document.querySelector(".rt-tabbody");
          if (!tabbody) return null;
          const section = document.querySelector(".rt-section");
          let textSmPx = "";
          let s3Px = "";
          let s4Px = "";
          if (section) {
            const probe = document.createElement("span");
            probe.style.fontSize = "var(--text-sm)";
            probe.style.marginTop = "var(--s3)";
            section.appendChild(probe);
            const pcs = getComputedStyle(probe);
            textSmPx = pcs.fontSize;
            s3Px = pcs.marginTop;
            probe.style.marginTop = "";
            probe.style.padding = "var(--s4) 0 0";
            s4Px = getComputedStyle(probe).paddingTop;
            probe.remove();
          }

          const headings = [...tabbody.querySelectorAll(".rt-list-h")];
          const headingInfo = headings.map((h) => {
            const cs = getComputedStyle(h);
            return {
              fontSize: cs.fontSize,
              fontWeight: cs.fontWeight,
              marginTop: cs.marginTop,
            };
          });

          const stagelistAfter = (h: Element) => {
            let sib: Element | null = h.nextElementSibling;
            if (sib?.classList.contains("rt-list-sub")) sib = sib.nextElementSibling;
            return sib?.classList.contains("rt-stagelist") ? sib : null;
          };

          const headingToListGaps: number[] = [];
          let teamSubGaps: { headToSub: number; subToList: number } | null = null;
          for (const h of headings) {
            const next = h.nextElementSibling;
            if (next?.classList.contains("rt-list-sub")) {
              const list = next.nextElementSibling;
              if (list?.classList.contains("rt-stagelist")) {
                teamSubGaps = {
                  headToSub: next.getBoundingClientRect().top - h.getBoundingClientRect().bottom,
                  subToList: list.getBoundingClientRect().top - next.getBoundingClientRect().bottom,
                };
              }
            } else if (next?.classList.contains("rt-stagelist")) {
              headingToListGaps.push(next.getBoundingClientRect().top - h.getBoundingClientRect().bottom);
            }
          }

          const teamStage = tabbody.querySelector(".rt-stage.is-team");
          const teamStageStyle = teamStage
            ? {
                borderTopStyle: getComputedStyle(teamStage).borderTopStyle,
                backgroundColor: getComputedStyle(teamStage).backgroundColor,
              }
            : null;

          const parentChecks = headings.map((h) => {
            const list = stagelistAfter(h);
            const sub = h.nextElementSibling;
            const teamSubOk =
              h.getAttribute("data-testid") !== "rt-stages-team" ||
              (sub?.classList.contains("rt-list-sub") && sub.parentElement === tabbody);
            return (
              h.parentElement === tabbody &&
              teamSubOk &&
              list != null &&
              list.parentElement === tabbody
            );
          });

          return {
            headingCount: headings.length,
            headingInfo,
            textSmPx,
            s3Px,
            s4Px,
            headingToListGaps,
            teamSubGaps,
            parentChecks,
            teamStageStyle,
          };
        });

        expect(metrics).not.toBeNull();
        expect(metrics!.headingCount).toBe(3);
        expect(metrics!.parentChecks.every(Boolean)).toBe(true);

        for (const h of metrics!.headingInfo) {
          expect(h.fontSize).toBe(metrics!.textSmPx);
          expect(h.fontWeight).toBe("800");
          expect(h.marginTop).toBe(metrics!.s3Px);
        }

        expect(metrics!.headingToListGaps).toHaveLength(2);
        expect(metrics!.teamSubGaps).not.toBeNull();
        const gapS4 = Math.round(parseFloat(metrics!.s4Px));
        for (const gap of metrics!.headingToListGaps) {
          expect(Math.round(gap)).toBe(gapS4);
        }
        expect(Math.round(metrics!.teamSubGaps!.subToList)).toBe(gapS4);

        expect(metrics!.teamStageStyle?.borderTopStyle).toBe("dashed");
        expect(metrics!.teamStageStyle?.backgroundColor).toBe("rgba(0, 0, 0, 0)");

        await page.close();
      });

      it(`route now foreign stage ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`own-now-${vp.label}-${theme}`, buildHtml(nowBody, theme));
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        await assertNoOverflow(page);

        const nowStyle = await page.locator(".rt-now.is-team").evaluate((el) => ({
          borderTopStyle: getComputedStyle(el).borderTopStyle,
          who: el.querySelector('[data-testid="rt-now-who"]')?.textContent ?? "",
        }));

        expect(nowStyle.borderTopStyle).toBe("dashed");
        expect(nowStyle.who).toContain("делает");
        expect(nowStyle.who).toContain("Андрей К.");

        await page.close();
      });
    }
  }
});