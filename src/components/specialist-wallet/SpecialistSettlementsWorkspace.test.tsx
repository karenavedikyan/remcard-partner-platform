import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SpecialistSettlementsWorkspace } from "./SpecialistSettlementsWorkspace";
import { RemcardApiError } from "@/lib/api-client";

vi.mock("@/lib/settlements-loader", () => ({
  fetchSettlements: vi.fn(),
  isSettlementsAccessDenied: vi.fn((error: unknown) =>
    error instanceof RemcardApiError && (error.status === 403 || error.status === 404),
  ),
}));

vi.mock("@/lib/specialist-settlements/period", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/specialist-settlements/period")>();
  return {
    ...actual,
    fetchSettlementPeriod: vi.fn(),
  };
});

import { fetchSettlements } from "@/lib/settlements-loader";
import { fetchSettlementPeriod } from "@/lib/specialist-settlements/period";
import { settlementPeriodAcceptanceFixture } from "@/lib/specialist-settlements/period.fixture";

describe("SpecialistSettlementsWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchSettlementPeriod).mockResolvedValue(settlementPeriodAcceptanceFixture());
  });

  it("shows error with retry instead of zero balances", async () => {
    vi.mocked(fetchSettlements).mockRejectedValue(new RemcardApiError(500, "Сбой сервера"));

    render(<SpecialistSettlementsWorkspace />);

    expect(await screen.findByText(/сбой сервера/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /повторить/i })).toBeInTheDocument();
    expect(screen.queryByTestId("specialist-wallet-receivable-total")).toBeNull();
  });

  it("shows separate receivable and payable totals and drill-down", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "Только подтверждённые покупки.",
      receivable: [
        {
          id: "b1",
          orderId: "o1",
          accrualType: "bonus",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          amount: 100,
          basis: "Сертификат RC-1",
          status: "CONFIRMED",
          createdAt: "2026-10-01T10:00:00.000Z",
        },
      ],
      payable: [
        {
          id: "b2",
          orderId: "o2",
          accrualType: "bonus",
          counterpartyId: "pro-1",
          counterpartyName: "Beta Pro",
          amount: 40,
          basis: "Сертификат RC-2",
          status: "CONFIRMED",
          createdAt: "2026-10-02T10:00:00.000Z",
        },
      ],
      completed: [],
    });

    render(<SpecialistSettlementsWorkspace />);

    expect(await screen.findByTestId("specialist-wallet-receivable-total")).toHaveTextContent(
      /100/,
    );
    expect(screen.getByTestId("specialist-wallet-payable-total")).toHaveTextContent(/40/);

    const user = userEvent.setup();
    await user.click(screen.getByTestId("specialist-wallet-payable-total"));
    expect(await screen.findByText(/^Я должен$/)).toBeInTheDocument();
    expect(screen.getByText("Beta Pro")).toBeInTheDocument();
    expect(screen.queryByText(/завершённые/i)).toBeNull();
  });

  it("shows period validation error without treating it as empty data", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [
        {
          id: "b1",
          orderId: "o1",
          accrualType: "bonus",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          amount: 100,
          basis: "Сертификат RC-1",
          status: "CONFIRMED",
          createdAt: "2026-10-01T10:00:00.000Z",
        },
      ],
      payable: [],
      completed: [],
    });
    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-settlements-workspace");
    const user = userEvent.setup();
    await user.click(screen.getByText(/поиск и фильтры/i));
    const from = screen.getByLabelText("Период с");
    const to = screen.getByLabelText("Период по");
    await user.clear(from);
    await user.type(from, "2026-10-20");
    await user.clear(to);
    await user.type(to, "2026-10-01");
    expect(await screen.findByRole("alert")).toHaveTextContent(/не может быть позже/i);
  });

  it("shows partner record count on partner compact row", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [
        {
          id: "b1",
          orderId: "o1",
          accrualType: "bonus",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          amount: 100,
          basis: "Сертификат RC-1",
          status: "CONFIRMED",
          createdAt: "2026-10-01T10:00:00.000Z",
        },
        {
          id: "b2",
          orderId: "o2",
          accrualType: "bonus",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          amount: 50,
          basis: "Сертификат RC-2",
          status: "CONFIRMED",
          createdAt: "2026-10-02T10:00:00.000Z",
        },
      ],
      payable: [],
      completed: [],
    });

    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-wallet-receivable-total");
    await userEvent.click(screen.getByTestId("specialist-wallet-receivable-total"));
    expect(await screen.findByText(/2 начисления/i)).toBeInTheDocument();
  });

  it("shows new-partner empty onboarding on successful zero ledger", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [],
      payable: [],
      completed: [],
    });
    render(<SpecialistSettlementsWorkspace walletEmptyViewerRole="specialist" />);
    expect(await screen.findByTestId("wallet-empty-state")).toBeInTheDocument();
    expect(screen.queryByTestId("specialist-wallet-receivable-total")).toBeNull();
  });

  it("keeps legacy ledger chrome when viewer role is omitted on zero payload", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [],
      payable: [],
      completed: [],
    });
    render(<SpecialistSettlementsWorkspace />);
    expect(await screen.findByTestId("specialist-wallet-receivable-total")).toBeInTheDocument();
    expect(screen.queryByTestId("wallet-empty-state")).toBeNull();
  });

  it("keeps ledger UI when completed history exists", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [],
      payable: [],
      completed: [
        {
          id: "c1",
          orderId: "o1",
          accrualType: "bonus",
          counterpartyId: "p1",
          counterpartyName: "Partner",
          amount: 10,
          basis: "b",
          status: "PAID",
          createdAt: "2026-10-01T10:00:00.000Z",
          paidAt: "2026-10-02T10:00:00.000Z",
          direction: "receivable",
        },
      ],
    });
    render(<SpecialistSettlementsWorkspace />);
    expect(await screen.findByTestId("specialist-wallet-receivable-total")).toBeInTheDocument();
    expect(screen.queryByTestId("wallet-empty-state")).toBeNull();
  });

  it("uses user-facing copy without paidAt jargon when ledger has rows", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [
        {
          id: "b1",
          orderId: "o1",
          accrualType: "bonus",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          amount: 1,
          basis: "Сертификат RC-1",
          status: "CONFIRMED",
          createdAt: "2026-10-01T10:00:00.000Z",
        },
      ],
      payable: [],
      completed: [],
    });
    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-settlements-workspace");
    expect(
      screen.getByText(/подтверждение получения вторым участником/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/paidAt/i)).toBeNull();
    expect(screen.queryByText(/legacy PAID/i)).toBeNull();
  });

  it("shows 1C reconciliation block on сверка за период with INN when provided", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [
        {
          id: "b1",
          orderId: "o1",
          accrualType: "bonus",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          amount: 100,
          pendingAmount: 25,
          basis: "Сертификат RC-1",
          status: "CONFIRMED",
          createdAt: "2026-10-01T10:00:00.000Z",
          counterpartyInn: "7707083893",
        },
      ],
      payable: [],
      completed: [],
    });
    const user = userEvent.setup();
    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    const block = await screen.findByTestId("settlement-1c");
    expect(block).toHaveTextContent("Сводка для сверки с 1С");
    expect(block).toHaveTextContent("ИНН 7707083893");
    expect(block).toHaveTextContent("В ожидании");
    expect(block).toHaveTextContent("Итого");
  });

  it("does not show INN line in 1C block when counterparty has no INN", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [
        {
          id: "b1",
          orderId: "o1",
          accrualType: "bonus",
          counterpartyId: "store-2",
          counterpartyName: "Beta Shop",
          amount: 50,
          basis: "Сертификат RC-2",
          status: "CONFIRMED",
          createdAt: "2026-10-01T10:00:00.000Z",
        },
      ],
      payable: [],
      completed: [],
    });
    const user = userEvent.setup();
    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    const block = await screen.findByTestId("settlement-1c");
    expect(block).toHaveTextContent("Beta Shop");
    expect(block).not.toHaveTextContent(/ИНН/);
    expect(block).not.toHaveTextContent(/не указан/i);
  });

  it("shows period balance from server and net closing delta", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [],
      payable: [],
      completed: [],
    });
    const user = userEvent.setup();
    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    expect(await screen.findByTestId("reconciliation-receivable-opening")).toHaveTextContent(
      /50/,
    );
    expect(screen.getByTestId("reconciliation-receivable-closing")).toHaveTextContent(/110/);
    expect(screen.getByTestId("reconciliation-payable-closing")).toHaveTextContent(/40/);
    expect(screen.getByTestId("reconciliation-net")).toHaveTextContent(/Партнёры должны вам.*70/i);
    expect(fetchSettlementPeriod).toHaveBeenCalled();
  });

  it("does not request period data when reconciliation dates are invalid", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [],
      payable: [],
      completed: [],
    });
    const user = userEvent.setup();
    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    await screen.findByTestId("reconciliation-from");
    vi.mocked(fetchSettlementPeriod).mockClear();
    await user.clear(screen.getByTestId("reconciliation-to"));
    await user.type(screen.getByTestId("reconciliation-to"), "2026-10-01");
    await user.clear(screen.getByTestId("reconciliation-from"));
    await user.type(screen.getByTestId("reconciliation-from"), "2026-10-20");
    expect(await screen.findByTestId("reconciliation-error")).toHaveTextContent(/обе даты/i);
    expect(fetchSettlementPeriod).not.toHaveBeenCalled();
  });

  it("opens partner reconciliation from 1C summary and returns to general view", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [
        {
          id: "b1",
          orderId: "o1",
          accrualType: "bonus",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          amount: 100,
          basis: "Сертификат RC-1",
          status: "CONFIRMED",
          createdAt: "2026-10-01T10:00:00.000Z",
        },
      ],
      payable: [
        {
          id: "b2",
          orderId: "o2",
          accrualType: "bonus",
          counterpartyId: "pro-1",
          counterpartyName: "Beta Pro",
          amount: 40,
          basis: "Сертификат RC-2",
          status: "CONFIRMED",
          createdAt: "2026-10-02T10:00:00.000Z",
        },
      ],
      completed: [],
    });
    const user = userEvent.setup();
    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    const block = await screen.findByTestId("settlement-1c");
    await user.click(within(block).getByRole("button", { name: /Alpha Shop/i }));
    expect(await screen.findByText(/Сверка с партнёром Alpha Shop/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /к общей сверке/i }));
    expect(await screen.findByText(/^Сверка за период$/i)).toBeInTheDocument();
  });

  it("hides payable row and net footer for incoming-only reconciliation", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [],
      payable: [],
      completed: [],
    });
    const user = userEvent.setup();
    render(<SpecialistSettlementsWorkspace incomingOnly />);
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    await screen.findByTestId("reconciliation-receivable");
    expect(screen.queryByTestId("reconciliation-payable")).toBeNull();
    expect(screen.queryByTestId("reconciliation-net")).toBeNull();
    expect(screen.queryByTestId("settlement-1c-net")).toBeNull();
  });

  it("shows accrual and purchase links when period event matches completed obligation", async () => {
    vi.mocked(fetchSettlements).mockResolvedValue({
      coverageNote: "",
      receivable: [],
      payable: [],
      completed: [
        {
          id: "c-done",
          orderId: "order-paid",
          accrualType: "bonus",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          amount: 25,
          basis: "Сертификат RC-D",
          status: "PAID",
          createdAt: "2026-09-01T10:00:00.000Z",
          paidAt: "2026-10-06T10:00:00.000Z",
          direction: "receivable",
        },
      ],
    });
    vi.mocked(fetchSettlementPeriod).mockResolvedValue({
      ...settlementPeriodAcceptanceFixture(),
      events: [
        {
          obligationId: "c-done",
          orderId: "order-paid",
          counterpartyId: "store-1",
          counterpartyName: "Alpha Shop",
          direction: "receivable",
          type: "payment",
          at: "2026-10-06T10:00:00.000Z",
          amount: 25,
        },
      ],
    });
    const user = userEvent.setup();
    render(<SpecialistSettlementsWorkspace />);
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    await user.click(await screen.findByText(/получение подтверждено/i));
    const accrual = await screen.findByRole("link", { name: /начисление/i });
    expect(accrual).toHaveAttribute("href", expect.stringContaining("c-done"));
    expect(screen.getByRole("link", { name: /покупка/i })).toHaveAttribute(
      "href",
      "/history/purchases/order-paid",
    );
  });
});
