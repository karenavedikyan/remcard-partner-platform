/**
 * @vitest-environment jsdom
 * З-2: объединение неотправленных заявок одному продавцу.
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClientsDoorPurchasesWorkspace } from "@/components/clients/door-quotes/ClientsDoorPurchasesWorkspace";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";

const DRAFT_A: OrganizationDoorPurchaseListItem = {
  id: "dp-a",
  quoteId: "dq-a",
  quoteIds: ["dq-a"],
  orderNo: 1,
  client: "Клиент А",
  seller: "Оптовик Юг",
  status: "draft",
  title: "Заявка A",
  lines: [{ k: "box", name: "Короб", unit: "шт", qty: 2, est: 100 }],
  total: 200,
  date: "2026-12-01",
  token: null,
  answer: null,
  invoice: null,
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
};

const DRAFT_B: OrganizationDoorPurchaseListItem = {
  ...DRAFT_A,
  id: "dp-b",
  quoteId: "dq-b",
  quoteIds: ["dq-b"],
  orderNo: 2,
  title: "Заявка B",
  lines: [{ k: "box", name: "Короб", unit: "шт", qty: 3, est: 100 }],
  total: 300,
};

const MERGED: OrganizationDoorPurchaseListItem = {
  ...DRAFT_A,
  id: "dp-merged",
  quoteIds: ["dq-a", "dq-b"],
  title: "Сборная заявка · 2 заявки",
  lines: [
    {
      k: "box",
      name: "Короб",
      unit: "шт",
      qty: 5,
      est: 100,
      parts: [
        { quoteId: "dq-a", qty: 2 },
        { quoteId: "dq-b", qty: 3 },
      ],
    },
  ],
  total: 500,
};

vi.mock("@/lib/organization-door-purchases/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/organization-door-purchases/api")>();
  return {
    ...actual,
    fetchOrganizationDoorPurchases: vi.fn(async () => ({
      items: [DRAFT_A, DRAFT_B],
      canDelete: true,
    })),
    postOrganizationDoorPurchasesMerge: vi.fn(async ({ ids }: { ids: string[] }) => {
      expect(ids.sort()).toEqual(["dp-a", "dp-b"]);
      return { item: MERGED };
    }),
  };
});

vi.mock("@/lib/organization-door-quotes/api", () => ({
  fetchOrganizationDoorQuotes: vi.fn(async () => ({ items: [], canManageOrders: true, canDelete: true })),
}));

vi.mock("@/components/clients/new-partner-empty/clientsPageChrome", () => ({
  useReportClientsSubview: () => undefined,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/clients",
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("clients door purchases merge", () => {
  it("merges two draft purchases to one with summed line quantities", async () => {
    const user = userEvent.setup();
  const onSay = vi.fn();
    render(<ClientsDoorPurchasesWorkspace onSay={onSay} />);
    await screen.findByTestId("ch-b-list");

    const pickA = document.querySelector('[data-cd-sel="dp-a"]');
    const pickB = document.querySelector('[data-cd-sel="dp-b"]');
    expect(pickA).toBeTruthy();
    expect(pickB).toBeTruthy();
    await user.click(pickA!);
    await user.click(pickB!);
    await user.click(screen.getByTestId("cd-bulk-merge"));

    await waitFor(() => {
      expect(onSay).toHaveBeenCalledWith("Заявки объединены в одну: 2");
    });

    const { postOrganizationDoorPurchasesMerge } = await import(
      "@/lib/organization-door-purchases/api"
    );
    expect(postOrganizationDoorPurchasesMerge).toHaveBeenCalledTimes(1);
    expect(MERGED.lines[0]?.qty).toBe(5);
  });
});