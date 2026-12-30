/**
 * @vitest-environment jsdom
 * ЗК-1: вкладка «Задания» в калькуляторе.
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import quotesCss from "./door-quotes-desk.module.css";
import { DoorCalculatorLkWizard } from "@/components/doorCalculator/DoorCalculatorLkWizard";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

let mockSearch = "tab=tasks";
const routerPush = vi.fn();
let tasks: OrganizationCalcCrewTaskListItem[] = [];
let statusPosts: Array<{ id: string; action: string; executor?: string }> = [];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: routerPush }),
  useSearchParams: () => new URLSearchParams(mockSearch),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: vi.fn().mockResolvedValue("allowed"),
  fetchOrganizationDoorQuotesMine: vi.fn().mockResolvedValue({ items: [], canManageOrders: true }),
  fetchOrganizationDoorQuotes: vi.fn().mockResolvedValue({ items: [], canManageOrders: true }),
  fetchOrganizationDoorQuote: vi.fn(),
  postOrganizationDoorQuote: vi.fn(),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));

vi.mock("@/lib/organization-door-purchases/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/organization-door-purchases/api")>()),
  fetchOrganizationDoorPurchases: vi.fn().mockResolvedValue({ items: [] }),
}));

vi.mock("@/lib/organization-calc-crew-tasks/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/organization-calc-crew-tasks/api")>();
  return {
    ...actual,
    fetchOrganizationCalcCrewTasks: vi.fn(async () => ({ items: tasks })),
    fetchOrganizationCalcCrewTasksForDesk: vi.fn(async () => ({ items: tasks })),
    postOrganizationCalcCrewTasksBulk: vi.fn(async () => ({ done: [], skipped: [] })),
    postOrganizationCalcCrewTask: vi.fn(async (body) => {
      const item: OrganizationCalcCrewTaskListItem = {
        id: "ct-new",
        quoteId: body.quoteId ?? null,
        orderNo: null,
        executor: body.executor?.trim() ?? "",
        title: body.title?.trim() || body.works[0]?.name || "Задание",
        client: "",
        place: body.place?.trim() ?? "",
        context: body.place?.trim() ?? "",
        works: body.works,
        total: body.works.reduce((s, w) => s + w.qty * w.price, 0),
        status: body.executor?.trim() ? "work" : "new",
        archivedAt: null,
        deletedAt: null,
        purgeAt: null,
        daysLeft: null,
        token: null,
        createdAt: "2026-03-20T10:00:00.000Z",
        updatedAt: "2026-03-20T10:00:00.000Z",
      };
      tasks = [item, ...tasks];
      return { item };
    }),
    postOrganizationCalcCrewTaskStatus: vi.fn(async (id, action, executor) => {
      statusPosts.push({ id, action, executor });
      const cur = tasks.find((t) => t.id === id);
      if (!cur) throw new Error("missing");
      let next = { ...cur };
      if (action === "assign" && executor) {
        next = { ...next, executor, status: "work" };
      }
      if (action === "done") {
        next = { ...next, status: "done" };
      }
      tasks = tasks.map((t) => (t.id === id ? next : t));
      return { item: next };
    }),
  };
});

vi.mock("@/components/doorCalculator/usePartnerDoorCatalogModels", () => ({
  usePartnerDoorCatalogModels: () => ({
    models: [],
    status: "ready" as const,
    errorMessage: null,
    reload: vi.fn(),
  }),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorAccessories", () => ({
  usePartnerDoorAccessories: () => ({
    items: [],
    status: "ready" as const,
    errorMessage: null,
    reload: vi.fn(),
  }),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorRates", () => ({
  usePartnerDoorRates: () => ({
    items: [],
    status: "ready" as const,
    canEdit: true,
    errorMessage: null,
    reload: vi.fn(),
  }),
}));

const ownerUser: AuthUser = {
  id: "owner-1",
  displayName: "Владелец",
  role: "PRO",
  partnerType: "STORE",
  partnerActivities: ["STORE"],
  city: null,
  specializations: [],
  storeCategories: ["doors"],
};

const ownerPro: ProContextSnapshot = {
  role: "ORG_OWNER",
  organization: { id: "org-1", name: "Магазин", partnerType: "STORE", storeCategories: ["doors"] },
  branches: [],
  activeBranch: null,
};

beforeEach(() => {
  tasks = [];
  statusPosts = [];
  mockSearch = "tab=tasks";
  routerPush.mockReset();
});

afterEach(() => {
  cleanup();
});

function moduleCssWithHashes(filePath: string, map: Record<string, string>) {
  let css = readFileSync(filePath, "utf8");
  for (const [key, hash] of Object.entries(map)) {
    css = css.replace(new RegExp(`\\.${key}\\b`, "g"), `.${hash}`);
  }
  return css;
}

const STYLES = moduleCssWithHashes(
  path.join(process.cwd(), "src/components/clients/door-quotes/door-quotes-desk.module.css"),
  quotesCss as Record<string, string>,
);

function shellHtml(markup: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${STYLES}
html,body{margin:0;min-height:100%;background:var(--bg);padding:16px;box-sizing:border-box}
*,*::before,*::after{box-sizing:border-box}
dialog{max-width:100%}
</style></head><body><div class="door-wizard ctx-lk embedded-in-cabinet">${markup}</div></body></html>`;
}

describe("clients door tasks desk", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  it("новое задание сохраняется, назначается и переходит в «Выполнено»", async () => {
    const user = userEvent.setup();
    const presentation = cabinetPresentationFixture(ownerUser, ownerPro);
    render(
      <CabinetPresentationProvider value={presentation}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );

    await screen.findByTestId("calc-tasks-embed");
    await user.click(screen.getByTestId("cd-t-new"));

    const dialog = await screen.findByTestId("cd-task-blank");
    await user.type(within(dialog).getByTestId("cd-title"), "Установка дверей");
    const nameInputs = dialog.getElementsByTagName("input");
    const workName = [...nameInputs].find((el) => el.getAttribute("aria-label") === "Работа");
    const workQty = [...nameInputs].find((el) => el.getAttribute("aria-label") === "Объём");
    const workPrice = [...nameInputs].find((el) => el.getAttribute("aria-label") === "Оплата за ед.");
    expect(workName && workQty && workPrice).toBeTruthy();
    await user.clear(workName!);
    await user.type(workName!, "Установка двери с коробкой");
    await user.clear(workQty!);
    await user.type(workQty!, "2");
    await user.clear(workPrice!);
    await user.type(workPrice!, "2500");

    await user.click(within(dialog).getByTestId("cd-t-blank-ok"));

    await waitFor(() => expect(tasks).toHaveLength(1));
    expect(tasks[0]?.status).toBe("new");

    await user.click(screen.getByTestId("ch-task-open-ct-new"));
    await screen.findByTestId("cd-task-card");
    await user.click(screen.getByTestId("cd-task-action-primary"));

    const assignDialog = await screen.findByTestId("cd-assign");
    await user.type(within(assignDialog).getByTestId("cd-assign-who"), "Монтаж-Юг");
    await user.click(within(assignDialog).getByTestId("cd-assign-ok"));

    await waitFor(() =>
      expect(statusPosts.some((p) => p.action === "assign" && p.executor === "Монтаж-Юг")).toBe(true),
    );
    expect(tasks[0]?.status).toBe("work");

    await user.click(screen.getByTestId("cd-task-action-primary"));
    await waitFor(() => expect(tasks[0]?.status).toBe("done"));
    expect(statusPosts.some((p) => p.action === "done")).toBe(true);
  });

  it("layout of task card dialog at 390 and 1386 in light and dark", async () => {
    const user = userEvent.setup();
    tasks = [
      {
        id: "ct-layout",
        quoteId: null,
        orderNo: null,
        executor: "Монтаж-Юг",
        title: "Установка дверей",
        client: "",
        place: "",
        context: "ул. Тестовая",
        works: [{ name: "Установка двери с коробкой", qty: 2, unit: "шт", price: 2500 }],
        total: 5000,
        status: "work",
        archivedAt: null,
        deletedAt: null,
        purgeAt: null,
        daysLeft: null,
        token: "tok-task",
        createdAt: "2026-03-20T10:00:00.000Z",
        updatedAt: "2026-03-20T10:00:00.000Z",
      },
    ];
    const presentation = cabinetPresentationFixture(ownerUser, ownerPro);
    const { container } = render(
      <CabinetPresentationProvider value={presentation}>
        <DoorCalculatorLkWizard />
      </CabinetPresentationProvider>,
    );
    await screen.findByTestId("calc-tasks-embed");
    await user.click(screen.getByTestId("ch-task-open-ct-layout"));
    await screen.findByTestId("cd-task-card");
    expect(screen.getByTestId("ch-tasks")).toBeTruthy();
    const markup = container.innerHTML;
    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(shellHtml(markup, theme), { waitUntil: "domcontentloaded" });
        await page.waitForSelector('[data-testid="cd-task-card"]');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${vp.label} ${theme}`).toBeLessThanOrEqual(2);
        await page.close();
      }
    }
  });
});