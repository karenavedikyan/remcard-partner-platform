// @vitest-environment jsdom
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectsListWorkspace } from "@/components/repair-projects/RepairProjectsListWorkspace";
import { RepairProjectAssignDialog } from "@/components/repair-projects/team/RepairProjectAssignDialog";
import { WizardWhoDialog } from "@/components/repair-projects/wizard/WizardWhoDialog";
import { DETAIL_FIXTURE_ACTIVE, NAVIGATOR_FIXTURE_STAGE_TASKS } from "@/lib/repair-projects/detail-fixtures";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { resetRepairProjectsListMetaForTests } from "@/lib/repair-projects/repair-projects-viewer-mode";

const LONG_STAFF_NAME =
  "Александр Константинович Воронцов-Барановский сорок символов+";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const fetchRepairProjects = vi.fn();
vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...orig,
    fetchRepairProjects: (...args: unknown[]) => fetchRepairProjects(...args),
  };
});

const staffHookRows = vi.fn(() => [
  {
    employeePublicId: "emp-long",
    name: LONG_STAFF_NAME,
    roleLabel: "Прораб",
  },
]);

vi.mock("@/lib/repair-projects/useRepairProjectStaffList", () => ({
  useRepairProjectStaffList: () => ({
    staff: staffHookRows(),
    loadFailed: false,
  }),
}));

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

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
<body class="rt-scope">${body}</body></html>`;
}

async function assertNoHorizontalScroll(page: import("playwright").Page): Promise<string> {
  return page.evaluate(() => {
    const delta = document.documentElement.scrollWidth - window.innerWidth;
    return `scrollWidth - innerWidth = ${delta}`;
  });
}

async function snapshotRenderedMarkup(
  browser: Browser,
  dir: string,
  baseName: string,
  getBodyHtml: () => Promise<string>,
): Promise<void> {
  const body = await getBodyHtml();
  for (const theme of THEMES) {
    for (const { width, label } of VIEWPORTS) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.setContent(buildHtml(body, theme));
      const line = await assertNoHorizontalScroll(page);
      expect(line).toBe("scrollWidth - innerWidth = 0");
      writeFileSync(path.join(dir, `${baseName}-${label}-${theme}.html`), await page.content());
      await page.close();
    }
  }
}

const navigatorTwoWorks: RepairNavigatorRef = {
  objectType: "apartment-new",
  roomType: null,
  stages: [
    {
      id: "L1-0",
      title: "Инженерия",
      icon: "zap",
      works: [
        { id: "electric", name: "Электрика", calc: [] },
        { id: "plumbing", name: "Сантехника", calc: [] },
      ],
    },
  ],
};

describe("staff cabinet layout", () => {
  let browser: Browser;
  let dir: string;

  beforeAll(async () => {
    browser = await chromium.launch();
    dir = mkdtempSync(path.join(tmpdir(), "rt-staff-layout-"));
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    resetRepairProjectsListMetaForTests();
    fetchRepairProjects.mockReset();
  });

  it("staff list workspace empty and with project", async () => {
    for (const [suffix, payload] of [
      [
        "empty",
        {
          viewerMode: "staff",
          projects: [],
          counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
        },
      ],
      [
        "list",
        {
          viewerMode: "staff",
          projects: [
            {
              id: "pr-staff-1",
              title: "Квартира · поручение",
              status: "active",
              filterBucket: "active",
              isViewerTurn: false,
              clientName: "Клиент",
              updatedAt: "2026-12-01T10:00:00.000Z",
            },
          ],
          counts: { all: 1, action: 0, active: 1, done: 0, archive: 0, trash: 0 },
        },
      ],
    ] as const) {
      fetchRepairProjects.mockResolvedValue(payload);
      const { container, unmount } = render(
        <RepairProjectsListWorkspace pageEyebrow="Специалист" />,
      );
      if (suffix === "empty") {
        await waitFor(() => expect(screen.getByTestId("rt-emp-empty")).toBeTruthy());
      } else {
        await waitFor(() => expect(screen.getByTestId("rt-list")).toBeTruthy());
      }
      const html = container.innerHTML;
      unmount();
      await snapshotRenderedMarkup(browser, dir, `staff-${suffix}`, async () => html);
    }
  });

  it("assign dialog staff row and long name", async () => {
    const stage = DETAIL_FIXTURE_ACTIVE.r.stages[0]!;
    await snapshotRenderedMarkup(browser, dir, "assign-staff", async () => {
      const { container, unmount } = render(
        <RepairProjectAssignDialog
          open
          title="Поручить: Диагностика"
          stage={stage}
          stageL1Id="L1-0"
          navigator={NAVIGATOR_FIXTURE_STAGE_TASKS}
          executors={[]}
          viewerMemberId="mem-lead"
          memberName={() => "исполнитель"}
          onClose={() => {}}
          onSubmit={async () => ({ ok: false as const, message: "" })}
        />,
      );
      await waitFor(() =>
        expect(screen.getAllByTestId("rt-who-employee").length).toBeGreaterThan(0),
      );
      const html = container.innerHTML;
      unmount();
      return html;
    });
  });

  it("wizard who dialog staff employee row", async () => {
    const st = freshWizardState();
    st.step = 3;
    const works = new Set(["electric"]);
    await snapshotRenderedMarkup(browser, dir, "wizard-who-staff", async () => {
      const { container, unmount } = render(
        <WizardWhoDialog
          open
          stages={navigatorTwoWorks.stages}
          works={works}
          assignees={st.workAssignees}
          assigneeSees={st.assigneeSees}
          target={{ mode: "stage", stageId: "L1-0" }}
          onClose={() => {}}
          onSave={() => {}}
        />,
      );
      await waitFor(() =>
        expect(screen.getAllByTestId("rt-who-employee").length).toBeGreaterThan(0),
      );
      const html = container.innerHTML;
      unmount();
      return html;
    });
  });
});