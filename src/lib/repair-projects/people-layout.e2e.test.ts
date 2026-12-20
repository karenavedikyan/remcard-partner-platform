// @vitest-environment node
/**
 * Playwright: вкладка «Команда» раздела и папка человека @ 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectPersonDetail } from "@/components/repair-projects/people/RepairProjectPersonDetail";
import { RepairProjectPersonRowCard } from "@/components/repair-projects/people/RepairProjectPersonRow";
import type { RepairProjectPersonRow } from "@/lib/repair-projects/people-types";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
    [key: string]: unknown;
  }) => createElement("a", { href, className, ...rest }, children),
}));

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const STAFF_IDLE: RepairProjectPersonRow = {
  key: "staff-e2e",
  isMe: false,
  isStaff: true,
  name: "Ирина Белова",
  roleLabel: "менеджер по работе с клиентами",
  hasAccount: true,
  load: {
    projects: 0,
    stages: 0,
    active: 0,
    todo: 0,
    done: 0,
    tasks: 0,
    left: 0,
  },
  items: [],
};

const PERSON: RepairProjectPersonRow = {
  key: "exec-e2e",
  isMe: false,
  isStaff: false,
  name: "Андрей Ковалёв",
  roleLabel: "Отделочник",
  hasAccount: true,
  load: {
    projects: 2,
    stages: 2,
    active: 1,
    todo: 1,
    done: 0,
    tasks: 6,
    left: 3,
  },
  items: [
    {
      projectId: "pr-a",
      projectName: "Квартира на ФМР с длинным названием для переноса",
      projectFinishDate: "2027-06-01",
      projectStagesTotal: 9,
      stageId: "st-a",
      stageL1Id: "L1-8",
      stageName: "Чистовая отделка",
      stageIcon: "paintbrush",
      status: "active",
      startDate: "2026-11-01",
      finishDate: "2026-12-30",
      tasks: 4,
      tasksDone: 1,
    },
    {
      projectId: "pr-b",
      projectName: "Дом в пригороде",
      projectFinishDate: null,
      projectStagesTotal: 6,
      stageId: "st-b",
      stageL1Id: "L1-7",
      stageName: "Инженерия",
      stageIcon: "plug",
      status: "todo",
      startDate: null,
      finishDate: null,
      tasks: 2,
      tasksDone: 0,
    },
  ],
};

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div class="stack rt-section" style="padding:16px">${body}</div></body></html>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rt-people-"));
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

describe("repair projects people layout", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  const listBody = `<p class="rt-list-sub rt-pp-lead">Кто чем занят</p><div class="rt-pp-list" data-testid="rt-people">${renderToStaticMarkup(
    createElement(RepairProjectPersonRowCard, { person: PERSON }),
  )}${renderToStaticMarkup(createElement(RepairProjectPersonRowCard, { person: STAFF_IDLE }))}</div>`;

  const detailBody = renderToStaticMarkup(
    createElement(RepairProjectPersonDetail, { person: PERSON }),
  );

  const staffDetailBody = renderToStaticMarkup(
    createElement(RepairProjectPersonDetail, { person: STAFF_IDLE }),
  );

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`people list ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`people-list-${vp.label}-${theme}`, buildHtml(listBody, theme));
        const page = await browser.newPage({ viewport: { width: vp.width, height: 1200 } });
        await page.goto(`file://${file}`);
        await assertNoOverflow(page);
        const accentBar = page.locator(".rt-load-bar i.is-active").first();
        const accentRgb = await page.evaluate(() => {
          const section = document.querySelector(".rt-section");
          const probe = document.createElement("i");
          probe.className = "is-active";
          probe.style.display = "none";
          section?.appendChild(probe);
          const bar = document.createElement("div");
          bar.className = "rt-load-bar";
          bar.appendChild(probe);
          section?.appendChild(bar);
          const rgb = getComputedStyle(probe).backgroundColor;
          bar.remove();
          return rgb;
        });
        const barColor = await accentBar.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(barColor).toBe(accentRgb);
        await page.close();
      });

      it(`person folder ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(`people-person-${vp.label}-${theme}`, buildHtml(detailBody, theme));
        const page = await browser.newPage({ viewport: { width: vp.width, height: 1400 } });
        await page.goto(`file://${file}`);
        await assertNoOverflow(page);
        expect(await page.getByTestId("rt-person-page").count()).toBe(1);
        expect(await page.getByTestId("rt-person-route").count()).toBe(2);
        await page.close();
      });

      it(`staff idle person ${vp.label}px ${theme}`, async () => {
        const file = writeFixture(
          `people-staff-idle-${vp.label}-${theme}`,
          buildHtml(staffDetailBody, theme),
        );
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.goto(`file://${file}`);
        await assertNoOverflow(page);
        expect(await page.getByTestId("rt-person-page").count()).toBe(1);
        expect(await page.getByTestId("rt-person-route").count()).toBe(0);
        await page.close();
      });
    }
  }
});