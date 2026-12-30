// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClientsDoorCrewTasksWorkspace } from "@/components/clients/door-quotes/ClientsDoorCrewTasksWorkspace";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import type { OrganizationCalcCrewTaskBulkResponse } from "@/lib/organization-calc-crew-tasks/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/clients",
  useSearchParams: () => new URLSearchParams("tab=tasks"),
}));

const baseTask = (id: string, bucket: "active" | "arch" | "trash"): OrganizationCalcCrewTaskListItem => ({
  id,
  quoteId: null,
  orderNo: null,
  title: `Задание ${id}`,
  client: "Клиент",
  place: "",
  context: "",
  executor: "Бригада",
  status: "work",
  total: 1000,
  works: [{ name: "Монтаж", qty: 1, unit: "шт", price: 1000 }],
  token: `tok-${id}`,
  createdAt: "2026-12-20T10:00:00.000Z",
  updatedAt: "2026-12-20T10:00:00.000Z",
  archivedAt: bucket === "arch" ? "2026-12-21T10:00:00.000Z" : null,
  deletedAt: bucket === "trash" ? "2026-12-22T10:00:00.000Z" : null,
  purgeAt: bucket === "trash" ? "2027-01-21T10:00:00.000Z" : null,
  daysLeft: bucket === "trash" ? 25 : null,
});

let deskItems: OrganizationCalcCrewTaskListItem[] = [baseTask("ct-1", "active")];
const onSay = vi.fn();

const bulkMock = vi.fn(
  async (): Promise<OrganizationCalcCrewTaskBulkResponse> => ({ done: ["ct-1"], skipped: [] }),
);

vi.mock("@/lib/organization-calc-crew-tasks/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/organization-calc-crew-tasks/api")>();
  return {
    ...actual,
    fetchOrganizationCalcCrewTasksForDesk: vi.fn(async () => ({ items: deskItems })),
    postOrganizationCalcCrewTasksBulk: (...args: unknown[]) => bulkMock(...args),
    postOrganizationCalcCrewTaskStatus: vi.fn(),
    postOrganizationCalcCrewTask: vi.fn(),
  };
});

vi.mock("@/lib/organization-door-quotes/api", () => ({
  fetchOrganizationDoorQuotes: vi.fn(async () => ({ items: [], canManageOrders: true, canDelete: true })),
}));

describe("clients door tasks lifecycle bulk", () => {
  beforeEach(() => {
    onSay.mockClear();
    bulkMock.mockClear();
    deskItems = [baseTask("ct-1", "active")];
    bulkMock.mockImplementation(async () => ({ done: ["ct-1"], skipped: [] }));
  });

  it("archives selected task from active list", async () => {
    const user = userEvent.setup();
    render(<ClientsDoorCrewTasksWorkspace reloadToken={0} onSay={onSay} />);
    await screen.findByTestId("ch-task-ct-1");

    await user.click(document.querySelector('[data-cd-sel="ct-1"]') as HTMLInputElement);
    await user.click(screen.getByTestId("cd-bulk-arch"));

    await waitFor(() =>
      expect(bulkMock).toHaveBeenCalledWith(
        expect.objectContaining({ action: "archive", ids: ["ct-1"] }),
      ),
    );
    expect(onSay).toHaveBeenCalled();
  });

  it("restores selected task from archive", async () => {
    deskItems = [baseTask("ct-arch", "arch")];
    bulkMock.mockImplementation(async () => ({ done: ["ct-arch"], skipped: [] }));
    const user = userEvent.setup();
    render(<ClientsDoorCrewTasksWorkspace reloadToken={0} onSay={onSay} />);
    await screen.findByTestId("cd-bucket-arch");
    await user.click(screen.getByTestId("cd-bucket-arch"));
    await screen.findByTestId("ch-task-ct-arch");

    await user.click(document.querySelector('[data-cd-sel="ct-arch"]') as HTMLInputElement);
    await user.click(screen.getByTestId("cd-bulk-unarch"));

    await waitFor(() =>
      expect(bulkMock).toHaveBeenCalledWith(
        expect.objectContaining({ action: "unarchive", ids: ["ct-arch"] }),
      ),
    );
  });

  it("purges selected task from trash", async () => {
    deskItems = [baseTask("ct-tr", "trash")];
    bulkMock.mockImplementation(async () => ({ done: ["ct-tr"], skipped: [] }));
    const user = userEvent.setup();
    render(<ClientsDoorCrewTasksWorkspace reloadToken={0} onSay={onSay} />);
    await screen.findByTestId("cd-bucket-trash");
    await user.click(screen.getByTestId("cd-bucket-trash"));
    await screen.findByTestId("ch-task-ct-tr");

    await user.click(document.querySelector('[data-cd-sel="ct-tr"]') as HTMLInputElement);
    await user.click(screen.getByTestId("cd-bulk-purge"));
    await user.click(screen.getByTestId("cd-purge-ok"));

    await waitFor(() =>
      expect(bulkMock).toHaveBeenCalledWith(
        expect.objectContaining({ action: "purge", ids: ["ct-tr"] }),
      ),
    );
  });

  it("shows message and keeps selection when bulk assign changes nothing", async () => {
    deskItems = [baseTask("ct-fail", "active")];
    bulkMock.mockImplementation(async () => ({ done: [], skipped: [{ id: "ct-fail", reason: "wrong_state" }] }));

    const user = userEvent.setup();
    render(<ClientsDoorCrewTasksWorkspace reloadToken={0} onSay={onSay} />);
    await screen.findByTestId("ch-task-ct-fail");

    const checkbox = document.querySelector('[data-cd-sel="ct-fail"]') as HTMLInputElement;
    await user.click(checkbox);
    expect(checkbox.checked).toBe(true);

    const crew = screen.getByTestId("cd-bulk-crew");
    await user.selectOptions(crew, "Бригада");

    await waitFor(() =>
      expect(onSay).toHaveBeenCalledWith("Не удалось выполнить действие. Повторите."),
    );
    expect(checkbox.checked).toBe(true);
  });
});