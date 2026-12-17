// @vitest-environment node
/**
 * Playwright: полоса чужого этапа и права — 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RtStageForeignBandMarkup } from "@/components/repair-projects/RtStageForeignBandMarkup";
import { stageDelegatedWhoLine } from "@/lib/repair-projects/ownership";
import { RepairProjectLifecycleRightsPanel } from "@/components/repair-projects/lifecycle/RepairProjectLifecycleRightsPanel";
import { DETAIL_FIXTURE_FOREIGN_VIEW } from "@/lib/repair-projects/detail-fixtures";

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

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rt-team-rights-"));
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

const detail = DETAIL_FIXTURE_FOREIGN_VIEW;
const stage = detail.r.stages[0]!;
const leadId = detail.r.members.find((m) => m.role === "lead")!.id;

describe("team stage view rights layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`foreign band and rights ${vp.label}px ${theme}`, async () => {
        const whoLine =
          stageDelegatedWhoLine(stage, detail.r.members, detail.viewer.memberId, leadId) ||
          "Андрей К.";
        const band = renderToStaticMarkup(
          createElement(RtStageForeignBandMarkup, {
            mode: "view",
            whoLine,
          }),
        );
        const rights = renderToStaticMarkup(
          createElement(RepairProjectLifecycleRightsPanel, {
            downloadForWorkers: false,
            teamRights: detail.r.teamRights ?? null,
            onToggleDownload: () => undefined,
            onToggleTeamView: () => undefined,
            onToggleTeamEdit: () => undefined,
          }),
        );
        const file = writeFixture(
          `team-rights-${theme}-${vp.label}`,
          buildHtml(`<section class="panel stack">${band}${rights}</section>`, theme),
        );
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        await assertNoOverflow(page);
        const bandLoc = page.locator('[data-testid="rt-stage-foreign"]');
        const bandClass = await bandLoc.evaluate((el) => el.className);
        expect(bandClass).toContain("is-view");
        expect(await page.locator('[data-testid="rt-team-view"]').count()).toBe(1);
        expect(await page.locator('[data-testid="rt-team-edit"]').count()).toBe(1);
        const bg = await bandLoc.evaluate((el) => getComputedStyle(el).backgroundColor);
        const teamTint = await page.evaluate(() => {
          const section = document.querySelector(".rt-section");
          if (!section) return "";
          const probe = document.createElement("span");
          probe.style.background = "var(--team-tint)";
          section.appendChild(probe);
          const rgb = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return rgb;
        });
        expect(bg).toBe(teamTint);
        await page.close();
      });
    }
  }
});