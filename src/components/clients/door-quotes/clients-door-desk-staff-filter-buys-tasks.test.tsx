// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ClientsDoorPurchasesWorkspace } from "@/components/clients/door-quotes/ClientsDoorPurchasesWorkspace";
import { ClientsDoorCrewTasksWorkspace } from "@/components/clients/door-quotes/ClientsDoorCrewTasksWorkspace";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/clients",
  useSearchParams: () => new URLSearchParams("tab=buys"),
}));

const presentation = cabinetPresentationFixture({
  partnerType: "STORE",
  storeCategories: ["doors"],
});

const purchaseBase = (
  over: Partial<OrganizationDoorPurchaseListItem>,
): OrganizationDoorPurchaseListItem => ({
  id: "dp-base",
  quoteId: null,
  quoteIds: [],
  orderNo: null,
  client: "",
  seller: "Поставщик",
  status: "draft",
  title: "Заявка",
  lines: [],
  total: null,
  date: "2026-03-01",
  token: null,
  answer: null,
  invoice: null,
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
  responsible: null,
  ...over,
});

const taskBase = (
  over: Partial<OrganizationCalcCrewTaskListItem>,
): OrganizationCalcCrewTaskListItem => ({
  id: "ct-base",
  quoteId: null,
  orderNo: null,
  executor: "Монтажник",
  title: "Задание",
  client: "",
  place: "",
  context: "",
  works: [],
  total: 0,
  status: "new",
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
  token: null,
  createdAt: "2026-03-01T10:00:00.000Z",
  updatedAt: "2026-03-01T10:00:00.000Z",
  responsible: null,
  ...over,
});

const purchaseItems: OrganizationDoorPurchaseListItem[] = [
  purchaseBase({ id: "dp-owner", seller: "Опт А" }),
  purchaseBase({
    id: "dp-maria",
    seller: "Опт Б",
    responsible: { userId: "u-maria", name: "Мария Орлова" },
  }),
];

const taskItems: OrganizationCalcCrewTaskListItem[] = [
  taskBase({ id: "ct-owner", executor: "Бригада 1" }),
  taskBase({
    id: "ct-maria",
    executor: "Бригада 2",
    responsible: { userId: "u-maria", name: "Мария Орлова" },
  }),
];

vi.mock("@/lib/organization-door-quotes/api", () => ({
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items: [],
    canManageOrders: true,
    canDelete: false,
  })),
}));

vi.mock("@/lib/organization-door-purchases/api", () => ({
  fetchOrganizationDoorPurchases: vi.fn(async () => ({
    items: purchaseItems,
    canDelete: false,
  })),
  postOrganizationDoorPurchasesBulk: vi.fn(),
  postOrganizationDoorPurchaseStatus: vi.fn(),
  postOrganizationDoorPurchasesMerge: vi.fn(),
}));

vi.mock("@/lib/organization-door-purchases/desk-responsible-api", () => ({
  fetchOrganizationDoorPurchasesResponsibleOptions: vi.fn(async () => ({
    users: [{ userId: "u-maria", name: "Мария Орлова" }],
  })),
  postOrganizationDoorPurchasesResponsible: vi.fn(async () => ({ done: ["dp-owner"], skipped: [] })),
  organizationDoorPurchasesResponsibleBulkApi: {
    fetchOptions: vi.fn(async () => ({
      users: [{ userId: "u-maria", name: "Мария Орлова" }],
    })),
    postBulk: vi.fn(async () => ({ done: ["dp-owner"], skipped: [] })),
  },
}));

vi.mock("@/lib/organization-calc-crew-tasks/api", () => ({
  fetchOrganizationCalcCrewTasksForDesk: vi.fn(async () => ({ items: taskItems })),
  postOrganizationCalcCrewTasksBulk: vi.fn(async () => ({ done: [], skipped: [] })),
  postOrganizationCalcCrewTaskStatus: vi.fn(),
}));

vi.mock("@/lib/organization-calc-crew-tasks/desk-responsible-api", () => ({
  fetchOrganizationCalcCrewTasksResponsibleOptions: vi.fn(async () => ({
    users: [{ userId: "u-maria", name: "Мария Орлова" }],
  })),
  postOrganizationCalcCrewTasksResponsible: vi.fn(async () => ({ done: ["ct-owner"], skipped: [] })),
  organizationCalcCrewTasksResponsibleBulkApi: {
    fetchOptions: vi.fn(async () => ({
      users: [{ userId: "u-maria", name: "Мария Орлова" }],
    })),
    postBulk: vi.fn(async () => ({ done: ["ct-owner"], skipped: [] })),
  },
}));

describe("door desk staff filter in purchases and tasks", () => {
  it("filters purchases by selected employee", async () => {
    const user = userEvent.setup();
    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorPurchasesWorkspace reloadToken={0} />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ch-b-deal-dp-owner")).toBeInTheDocument());
    await user.selectOptions(screen.getByTestId("cd-f-by"), "u-maria");

    await waitFor(() => {
      expect(screen.queryByTestId("ch-b-deal-dp-owner")).toBeNull();
      expect(screen.getByTestId("ch-b-deal-dp-maria")).toBeInTheDocument();
    });
  });

  it("bulk changes responsible on purchases", async () => {
    const user = userEvent.setup();
    const { organizationDoorPurchasesResponsibleBulkApi } = await import(
      "@/lib/organization-door-purchases/desk-responsible-api"
    );
    const onSay = vi.fn();
    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorPurchasesWorkspace reloadToken={0} onSay={onSay} />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ch-b-deal-dp-owner")).toBeInTheDocument());
    await user.click(screen.getByRole("checkbox", { name: /Выбрать: Опт А/i }));
    await waitFor(() => expect(screen.getByTestId("cd-bulk-by")).toBeInTheDocument());
    await user.selectOptions(screen.getByTestId("cd-bulk-by"), "u-maria");

    await waitFor(() => {
      expect(organizationDoorPurchasesResponsibleBulkApi.postBulk).toHaveBeenCalledWith({
        ids: ["dp-owner"],
        responsibleUserId: "u-maria",
      });
    });
    expect(onSay).toHaveBeenCalledWith("Ответственный изменён: 1");
  });

  it("filters tasks by selected employee", async () => {
    const user = userEvent.setup();
    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorCrewTasksWorkspace reloadToken={0} />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ch-task-ct-owner")).toBeInTheDocument());
    await user.selectOptions(screen.getByTestId("cd-f-by"), "u-maria");

    await waitFor(() => {
      expect(screen.queryByTestId("ch-task-ct-owner")).toBeNull();
      expect(screen.getByTestId("ch-task-ct-maria")).toBeInTheDocument();
    });
  });

  it("bulk changes responsible on tasks", async () => {
    const user = userEvent.setup();
    const { organizationCalcCrewTasksResponsibleBulkApi } = await import(
      "@/lib/organization-calc-crew-tasks/desk-responsible-api"
    );
    const onSay = vi.fn();
    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorCrewTasksWorkspace reloadToken={0} onSay={onSay} />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ch-task-ct-owner")).toBeInTheDocument());
    await user.click(screen.getByRole("checkbox", { name: /Выбрать: Бригада 1/i }));
    await waitFor(() => expect(screen.getByTestId("cd-bulk-by")).toBeInTheDocument());
    await user.selectOptions(screen.getByTestId("cd-bulk-by"), "me");

    await waitFor(() => {
      expect(organizationCalcCrewTasksResponsibleBulkApi.postBulk).toHaveBeenCalledWith({
        ids: ["ct-owner"],
        responsibleUserId: null,
      });
    });
    expect(onSay).toHaveBeenCalledWith("Ответственный изменён: 1");
  });
});