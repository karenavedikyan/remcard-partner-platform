/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DoorCalculatorMineJournal } from "./DoorCalculatorMineJournal";

const fetchMineMock = vi.fn();

vi.mock("@/lib/organization-door-quotes/api", () => ({
  fetchOrganizationDoorQuotesMine: () => fetchMineMock(),
}));

describe("DoorCalculatorMineJournal filters", () => {
  beforeEach(() => {
    fetchMineMock.mockResolvedValue({
      items: [
        {
          id: "peer-1",
          client: "А",
          title: "T",
          meta: "1 проём",
          total: 1,
          status: "peer",
          orderNo: null,
          createdAt: "a",
          updatedAt: "a",
        },
        {
          id: "in-1",
          client: "",
          title: "T",
          meta: "1 проём",
          total: 2,
          status: "incoming",
          orderNo: null,
          createdAt: "b",
          updatedAt: "b",
        },
      ],
    });
  });

  afterEach(() => {
    cleanup();
    fetchMineMock.mockReset();
  });

  it("чипы «Коллеге» и «От коллег» в порядке эталона и ?filter=peer|incoming", async () => {
    const user = userEvent.setup();
    render(
      <DoorCalculatorMineJournal
        active
        reloadToken={0}
        initialFilter="incoming"
        onOpenQuote={() => {}}
      />,
    );

    await screen.findByTestId("ch-journal");

    const chipIds = ["all", "draft", "quote", "client", "peer", "project", "incoming"] as const;
    const labels = chipIds.map((id) => screen.getByTestId(`ch-j-filter-${id}`).textContent);
    expect(labels).toEqual([
      "Все",
      "Черновики",
      "Просчёты",
      "Клиенту",
      "Коллеге",
      "В работе",
      "От коллег",
    ]);

    expect(screen.getByTestId("ch-j-filter-incoming")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("ch-j-filter-peer")).toHaveAttribute("aria-pressed", "false");

    await user.click(screen.getByTestId("ch-j-filter-peer"));
    expect(screen.getByTestId("ch-j-filter-peer")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("ch-j-peer-1")).toBeInTheDocument();
  });
});