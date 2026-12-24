// @vitest-environment jsdom
/**
 * Playwright: список проектов — сотрудник с правом и без, ведущий @ 390 / 1386, light/dark.
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { RepairProjectsListWorkspace } from "@/components/repair-projects/RepairProjectsListWorkspace";
import { resetRepairProjectsListMetaForTests } from "@/lib/repair-projects/repair-projects-viewer-mode";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/repair-projects/useRepairProjectsSectionScroll", () => ({
  useRepairProjectsSectionScroll: () => {},
}));

const fetchRepairProjects = vi.fn();
vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjects: () => fetchRepairProjects(),
  fetchRepairProjectIncomingTransfers: vi.fn().mockResolvedValue({ items: [] }),
  fetchRepairProjectTransferLink: vi.fn(),
  postRepairProjectImport: vi.fn(),
  postRepairProjectTransferAccept: vi.fn(),
  postRepairProjectTransferDecline: vi.fn(),
  postRepairProjectTransferLinkAccept: vi.fn(),
  postRepairProjectTransferLinkDecline: vi.fn(),
  postRepairProjectsBulk: vi.fn(),
  deleteRepairProjectPurge: vi.fn(),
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

const EMPTY_COUNTS = { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 };

function buildHtml(body: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope">${body}</body></html>`;
}

describe("staff create projects list layout", () => {
  let browser: Browser;
  let outDir: string;

  beforeAll(async () => {
    browser = await chromium.launch();
    outDir = path.join(process.cwd(), "artifacts/staff-create-projects-layout");
    mkdirSync(outDir, { recursive: true });
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    resetRepairProjectsListMetaForTests();
    fetchRepairProjects.mockReset();
  });

  async function snapshotList(
    baseName: string,
    payload: Parameters<typeof fetchRepairProjects.mockResolvedValue>[0],
    ready: () => Promise<void>,
  ): Promise<void> {
    fetchRepairProjects.mockResolvedValue(payload);
    const { container, unmount } = render(
      <RepairProjectsListWorkspace pageEyebrow="Специалист" />,
    );
    await ready();
    const body = container.innerHTML;
    unmount();

    for (const theme of THEMES) {
      for (const { width, label } of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.setContent(buildHtml(body, theme));
        const delta = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(delta).toBeLessThanOrEqual(2);
        const file = path.join(outDir, `${baseName}-${label}-${theme}.png`);
        await page.screenshot({ path: file, fullPage: true });
        expect(readFileSync(file).byteLength).toBeGreaterThan(500);
        await page.close();
      }
    }
  }

  it("staff without create right — empty assignments", async () => {
    await snapshotList(
      "staff-no-create-empty",
      {
        viewerMode: "staff",
        canCreateProjects: false,
        projects: [],
        counts: EMPTY_COUNTS,
      },
      async () => {
        await waitFor(() => expect(screen.getByTestId("rt-emp-empty")).toBeTruthy());
      },
    );
  });

  it("staff with create — button and draft", async () => {
    await snapshotList(
      "staff-create-draft",
      {
        viewerMode: "staff",
        canCreateProjects: true,
        projects: [],
        counts: EMPTY_COUNTS,
        drafts: [
          {
            id: "dr-staff-shot",
            title: "Квартира · черновик",
            offerId: "off-1",
            wizard: { step: 2 },
            updatedAt: "2026-12-22T12:00:00.000Z",
          },
        ],
      },
      async () => {
        await waitFor(() => expect(screen.getByTestId("rt-new")).toBeTruthy());
        expect(screen.getByTestId("rt-draft-row")).toBeTruthy();
      },
    );
  });

  it("owner list — create button unchanged", async () => {
    await snapshotList(
      "owner-list-create",
      {
        viewerMode: "lead",
        canCreateProjects: true,
        projects: [
          {
            id: "pr-1",
            name: "Квартира 64 м²",
            state: "active",
            scope: "whole",
            viewerRole: "lead",
            roleLabel: "Ведущий",
            leadName: null,
            customerTitle: "Клиент",
            currentStage: { id: "L1-0", name: "Инженерия", index: 1, total: 8 },
            progress: 12,
            total: 1_200_000,
            totalKind: "estimate",
            estimateRange: null,
            finishDate: null,
            finishLabel: null,
            doneAt: null,
            myMoves: 0,
            plan: 0,
            spent: 0,
          },
        ],
        counts: { all: 1, action: 0, active: 1, done: 0, archive: 0, trash: 0 },
      },
      async () => {
        await waitFor(() => expect(screen.getByTestId("rt-new")).toBeTruthy());
        expect(screen.getByTestId("rt-list")).toBeTruthy();
      },
    );
  });
});