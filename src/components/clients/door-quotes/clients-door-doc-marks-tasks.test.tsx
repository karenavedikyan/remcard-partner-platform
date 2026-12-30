// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { ClientsDoorQuotesWorkspace } from "@/components/clients/door-quotes/ClientsDoorQuotesWorkspace";
import { ClientsDoorCrewTasksWorkspace } from "@/components/clients/door-quotes/ClientsDoorCrewTasksWorkspace";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { doorQuoteListItemFixture } from "@/lib/organization-door-quotes/test-fixtures";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";

const openDoorDeskBulkPdfPrint = vi.fn(() => ({ ok: true as const, docCount: 2, problemCount: 0 }));

vi.mock("@/lib/organization-door-desk-lifecycle/open-door-desk-bulk-pdf", () => ({
  openDoorDeskBulkPdfPrint: (...args: unknown[]) => openDoorDeskBulkPdfPrint(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/clients",
  useSearchParams: () => new URLSearchParams("tab=quotes"),
}));

const presentation = cabinetPresentationFixture({
  partnerType: "STORE",
  storeCategories: ["doors"],
});

const taskItem = (id: string): OrganizationCalcCrewTaskListItem => ({
  id,
  quoteId: null,
  orderNo: null,
  title: `Работы ${id}`,
  client: "Клиент",
  place: "",
  context: "2 проёма",
  executor: "Бригада А",
  status: "work",
  total: 5000,
  works: [{ name: "Монтаж двери", qty: 2, unit: "шт", price: 2500 }],
  token: `tok-${id}`,
  createdAt: "2026-12-20T10:00:00.000Z",
  updatedAt: "2026-12-20T10:00:00.000Z",
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
});

const quoteItems = [
  doorQuoteListItemFixture({
    id: "q-docs",
    client: "Иванов",
    docs: { kp: true, buy: true, task: false },
  }),
];

vi.mock("@/lib/organization-door-quotes/api", () => ({
  postOrganizationDoorQuoteStatus: vi.fn(),
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items: quoteItems,
    canManageOrders: true,
    canDelete: false,
  })),
  fetchOrganizationDoorQuotesMine: vi.fn(async () => ({
    items: [],
    canManageOrders: true,
    canDelete: false,
  })),
}));

vi.mock("@/lib/organization-calc-crew-tasks/api", () => ({
  fetchOrganizationCalcCrewTasksForDesk: vi.fn(async () => ({
    items: [taskItem("ct-a"), taskItem("ct-b")],
  })),
  postOrganizationCalcCrewTasksBulk: vi.fn(),
  postOrganizationCalcCrewTask: vi.fn(),
  postOrganizationCalcCrewTaskStatus: vi.fn(),
}));

describe("door desk doc marks and tasks bulk pdf", () => {
  beforeEach(() => {
    openDoorDeskBulkPdfPrint.mockClear();
  });

  it("shows doc marks from docs on quote rows", async () => {
    render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorQuotesWorkspace reloadToken={0} />
      </CabinetPresentationProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("ch-deal-q-docs")).toBeInTheDocument());
    const row = screen.getByTestId("ch-deal-q-docs");
    expect(row).toHaveTextContent("КП");
    expect(row).toHaveTextContent("Заявка");
    expect(row.querySelector('[data-testid="cd-doc-marks"]')).toBeTruthy();
  });

  it("selecting two tasks opens bulk print with two documents", async () => {
    const user = userEvent.setup();
    render(<ClientsDoorCrewTasksWorkspace reloadToken={0} />);

    await waitFor(() => expect(screen.getByTestId("ch-task-ct-a")).toBeInTheDocument());

    await user.click(document.querySelector('[data-cd-sel="ct-a"]') as HTMLInputElement);
    await user.click(document.querySelector('[data-cd-sel="ct-b"]') as HTMLInputElement);

    const download = screen.getByTestId("cd-bulk-dl");
    await user.selectOptions(download, "pdf");

    await waitFor(() => expect(openDoorDeskBulkPdfPrint).toHaveBeenCalledTimes(1));
    const session = openDoorDeskBulkPdfPrint.mock.calls[0]?.[0] as { docs: { id: string }[] };
    expect(session.docs).toHaveLength(2);
    expect(session.docs.map((d) => d.id).sort()).toEqual(["ct-a", "ct-b"]);
  });
});