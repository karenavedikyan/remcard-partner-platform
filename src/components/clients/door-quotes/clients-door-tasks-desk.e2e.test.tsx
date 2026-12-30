/**
 * @vitest-environment jsdom
 * ЗК-1: вкладка «Задания» в калькуляторе.
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DoorCalculatorLkWizard } from "@/components/doorCalculator/DoorCalculatorLkWizard";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";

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

describe("clients door tasks desk", () => {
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
});