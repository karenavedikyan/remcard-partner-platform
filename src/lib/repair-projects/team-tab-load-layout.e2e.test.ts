// @vitest-environment node
/**
 * Playwright layout: нагрузка во вкладке «Команда» @ 390 / 1386, light/dark.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectDetailTeamTab } from "@/components/repair-projects/detail/RepairProjectDetailTeamTab";
import {
  DETAIL_FIXTURE_ACTIVE,
  NAVIGATOR_FIXTURE_APP_B,
} from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}));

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

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...actual,
    postRepairProjectMember: vi.fn(),
    postRepairProjectProgressLinkSend: vi.fn(),
    postRepairProjectProgressLinkRevoke: vi.fn(),
    patchRepairProjectRights: vi.fn(),
  };
});

vi.mock("@/components/repair-projects/worker/useRepairProjectWorkerLinkDialog", () => ({
  useRepairProjectWorkerLinkDialog: () => ({
    openForMember: () => {},
    dialog: null,
  }),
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

const leadId = DETAIL_FIXTURE_ACTIVE.viewer.memberId!;
const execId = "mem-exec-e2e";

function leadTeamDetail(): RepairProjectDetailResponse {
  return {
    viewer: DETAIL_FIXTURE_ACTIVE.viewer,
    r: {
      ...DETAIL_FIXTURE_ACTIVE.r,
      state: "active",
      team: {
        lead: {
          id: leadId,
          userId: "lead-user",
          role: "lead",
          status: "active",
          name: "Игорь Волков",
          roleLabel: "Прораб",
          scopeLabel: "Весь проект",
          scopeStageL1Ids: [],
          access: "leads",
          accessLabel: "Ведёт проект",
          personKey: "pk-lead",
        },
        executors: [
          {
            id: execId,
            userId: "exec-user",
            role: "executor",
            status: "active",
            name: "Алексей Смирнов",
            roleLabel: "Электрик",
            scopeLabel: "Инженерия",
            scopeStageL1Ids: ["L1-7"],
            access: "in_remcard",
            accessLabel: "В RemCard",
            personKey: "pk-exec",
          },
        ],
        customer: { title: null, know: "peers" },
        members: [
          {
            id: leadId,
            userId: "lead-user",
            role: "lead",
            status: "active",
            name: "Игорь Волков",
            roleLabel: "Прораб",
            scopeLabel: "Весь проект",
            scopeStageL1Ids: [],
            access: "leads",
            accessLabel: "Ведёт проект",
            personKey: "pk-lead",
          },
          {
            id: execId,
            userId: "exec-user",
            role: "executor",
            status: "active",
            name: "Алексей Смирнов",
            roleLabel: "Электрик",
            scopeLabel: "Инженерия",
            scopeStageL1Ids: ["L1-7"],
            access: "in_remcard",
            accessLabel: "В RemCard",
            personKey: "pk-exec",
          },
        ],
      },
      stages: [
        {
          ...DETAIL_FIXTURE_ACTIVE.r.stages[0]!,
          status: "active",
          tasks: DETAIL_FIXTURE_ACTIVE.r.stages[0]!.tasks.map((t) => ({
            ...t,
            responsibleMemberId: leadId,
          })),
        },
        {
          ...DETAIL_FIXTURE_ACTIVE.r.stages[1]!,
          stageL1Id: "L1-7",
          name: "Инженерия",
          status: "todo",
          tasks: [
            {
              id: "t-exec-long",
              title: "Длинное название задачи для переноса строк в чипе этапа",
              done: false,
              skipped: false,
              responsibleMemberId: execId,
              dueDate: null,
              workId: null,
              sum: null,
              note: null,
              stepId: null,
              nestedSubStageId: null,
            },
          ],
        },
      ],
      members: [
        {
          id: leadId,
          userId: "lead-user",
          role: "lead",
          status: "active",
          displayName: "Игорь Волков",
        },
        {
          id: execId,
          userId: "exec-user",
          role: "executor",
          status: "active",
          displayName: "Алексей Смирнов",
        },
      ],
    },
  };
}

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><div class="panel stack" style="padding:16px;max-width:100%">${body}</div></body></html>`;
}

function writeFixture(name: string, html: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "rt-team-load-"));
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

async function assertExecStageNoUnderline(page: import("playwright").Page) {
  const decorations = await page.evaluate(() => {
    const stage = document.querySelector(".rt-exec-stage");
    if (!stage) throw new Error("rt-exec-stage not found");
    const span = stage.querySelector("span");
    const small = stage.querySelector("small");
    if (!span || !small) throw new Error("rt-exec-stage parts missing");
    const line = (el: Element) => getComputedStyle(el).textDecorationLine;
    return { stage: line(stage), span: line(span), small: line(small) };
  });
  expect(decorations.stage).toBe("none");
  expect(decorations.span).toBe("none");
  expect(decorations.small).toBe("none");
}

describe("repair project team tab load layout", () => {
  let browser: Browser;
  const dirs: string[] = [];

  beforeAll(async () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>");
    vi.stubGlobal("document", dom.window.document);
    vi.stubGlobal("window", dom.window);
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
    for (const dir of dirs) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  for (const theme of ["light", "dark"] as const) {
    for (const vp of VIEWPORTS) {
      it(`team exec load ${vp.label}px ${theme}`, async () => {
        const body = renderToStaticMarkup(
          createElement(RepairProjectDetailTeamTab, {
            projectId: "pr-team-e2e",
            detail: leadTeamDetail(),
            navigator: NAVIGATOR_FIXTURE_APP_B,
            onDetailChange: () => {},
            onSay: () => {},
          }),
        );
        const file = writeFixture(`team-load-${theme}-${vp.label}`, buildHtml(body, theme));
        dirs.push(path.dirname(file));
        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: 900 });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("rt-exec-load").count()).toBe(2);
        expect(await page.getByTestId("rt-load").count()).toBe(2);
        await assertNoOverflow(page);
        await assertExecStageNoUnderline(page);
        await page.close();
      });
    }
  }
});