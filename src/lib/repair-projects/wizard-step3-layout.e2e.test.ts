// @vitest-environment node
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectSeesFieldset } from "@/components/repair-projects/team/RepairProjectSeesFieldset";
import { WizardStepStages } from "@/components/repair-projects/wizard/WizardStepStages";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import type {
  RepairCalculatorRef,
  RepairEstimateResponse,
  RepairNavigatorRef,
} from "@/lib/repair-projects/wizard-types";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const calc = {
  kinds: { foreman: { label: "Прораб", whole: true, works: ["electric"] } },
} as unknown as RepairCalculatorRef;

const navigator: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-7",
      title: "Инженерия",
      icon: "zap",
      works: [{ id: "electric", name: "Электрика", calc: [] }],
    },
  ],
};

const estimate = {
  displayTotal: 500_000,
  min: 400_000,
  max: 600_000,
  dmin: 10,
  dmax: 20,
  planTouched: false,
  objectSummary: "Квартира",
  planBars: [{ id: "L1-7", days: 10, total: 500_000 }],
} as RepairEstimateResponse;

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div class="rt-section" style="padding:16px">${body}</div></body></html>`;
}

describe("wizard step 3 assignment layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  const step3Props = {
    calc,
    navigator,
    obj: freshWizardState().obj,
    estimate,
    scope: "whole" as const,
    kind: "foreman",
    stages: navigator.stages,
    onEditAnswers: () => {},
    onScopeChange: () => {},
    onKindChange: () => {},
    onToggleWork: () => {},
    onOpenWhoForStage: () => {},
    onOpenWhoForPerson: () => {},
    onOpenTeamLink: () => {},
  };

  const body = renderToStaticMarkup(
    createElement(WizardStepStages, {
      ...step3Props,
      works: new Set(["electric"]),
      workAssignees: {
        electric: { kind: "link", displayName: "Сергей" },
      },
    }),
  );

  const bodyNoAssignments = renderToStaticMarkup(
    createElement(WizardStepStages, {
      ...step3Props,
      works: new Set(["electric"]),
      workAssignees: {},
    }),
  );

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`${vp.label}px ${theme}: no horizontal overflow on step 3 blocks`, async () => {
        const dir = mkdtempSync(path.join(tmpdir(), "rt-wiz3-"));
        const file = path.join(dir, `wiz3-${vp.label}-${theme}.html`);
        writeFileSync(file, buildHtml(body, theme), "utf8");
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        const metrics = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
        const stagewho = await page.locator(".rt-stagewho.is-set").evaluate((el) => {
          const s = getComputedStyle(el);
          return { border: s.borderColor, bg: s.backgroundColor };
        });
        expect(stagewho.border).toBeTruthy();
        expect(stagewho.bg).toBeTruthy();

        const layout = await page.locator(".rt-stagepick-row.has-who").evaluate((row) => {
          const name = row.querySelector(".rt-stagepick-name");
          const worksEl = row.querySelector(".rt-works");
          const who = row.querySelector("[data-testid='rt-wiz-who']");
          if (!name || !worksEl || !who) return null;
          const nr = name.getBoundingClientRect();
          const wr = worksEl.getBoundingClientRect();
          const whor = who.getBoundingClientRect();
          return {
            nameTop: nr.top,
            whoTop: whor.top,
            worksBottom: wr.bottom,
            worksRight: wr.right,
            whoLeft: whor.left,
          };
        });
        expect(layout).not.toBeNull();
        if (vp.width >= 700) {
          expect(Math.abs(layout!.nameTop - layout!.whoTop)).toBeLessThan(24);
          expect(layout!.whoLeft).toBeGreaterThan(layout!.worksRight - 8);
        } else {
          expect(layout!.whoTop).toBeGreaterThanOrEqual(layout!.worksBottom - 4);
        }

        await page.close();
      });
    }
  }

  const wizWhoFormBody = renderToStaticMarkup(
    createElement(
      "form",
      {
        className: "stack rt-dialog rt-assign rt-wwho",
        "data-testid": "rt-wiz-who-form",
      },
      createElement("fieldset", { className: "rt-assign-block" }, createElement("legend", null, "Кому")),
      createElement("fieldset", { className: "rt-assign-block" }, createElement("legend", null, "Что поручаете")),
      createElement(RepairProjectSeesFieldset, {
        value: { customer: true, amount: false },
        onChange: () => {},
      }),
      createElement("p", { className: "rt-assign-note" }, "Примечание"),
    ),
  );

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`wiz who dialog sees block ${vp.label}px ${theme}`, async () => {
        const dir = mkdtempSync(path.join(tmpdir(), "rt-wiz-who-"));
        const file = path.join(dir, `wiz-who-${vp.label}-${theme}.html`);
        writeFileSync(file, buildHtml(wizWhoFormBody, theme), "utf8");
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-wiz-who-form").count()).toBe(1);
        expect(await page.getByTestId("rt-sees").count()).toBe(1);
        const metrics = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
        const box = await page.getByTestId("rt-sees").boundingBox();
        expect(box).toBeTruthy();
        expect((box!.width ?? 0) + (box!.x ?? 0)).toBeLessThanOrEqual(vp.width + 2);
        await page.close();
      });
    }
  }

  it("1386 light: default stagewho uses user icon, no missing glyphs", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "rt-wiz3-"));
    const file = path.join(dir, "wiz3-default-1386-light.html");
    writeFileSync(file, buildHtml(bodyNoAssignments, "light"), "utf8");
    const page = await browser.newPage({ viewport: { width: 1386, height: 900 } });
    await page.goto(`file://${file}`);
    expect(await page.locator(".rt-icon-missing").count()).toBe(0);
    const ava = await page.locator(".rt-stagewho .rt-ava svg").first().evaluate((svg) => {
      const r = svg.getBoundingClientRect();
      return { width: r.width, height: r.height };
    });
    expect(ava.width).toBeGreaterThan(0);
    expect(ava.height).toBeGreaterThan(0);
    await page.close();
  });
});