import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SpecialistSettlementsWorkspace } from "./SpecialistSettlementsWorkspace";
import type { SettlementsResponse } from "@/lib/settlements-types";

vi.mock("@/lib/settlements-loader", () => ({
  fetchSettlements: vi.fn(),
  isSettlementsAccessDenied: vi.fn(() => false),
}));

vi.mock("@/lib/specialist-settlements/export-xlsx", () => ({
  downloadMasterSettlementsXlsx: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/specialist-settlements/period", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/specialist-settlements/period")>();
  return {
    ...actual,
    fetchSettlementPeriod: vi.fn(),
  };
});

import { fetchSettlementPeriod } from "@/lib/specialist-settlements/period";
import { settlementPeriodAcceptanceFixture } from "@/lib/specialist-settlements/period.fixture";

function previewFixture(payableOpenAmount: number, completedPayableAmount = 55): SettlementsResponse {
  return {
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
        amount: payableOpenAmount,
        basis: "Сертификат RC-2",
        status: "CONFIRMED",
        createdAt: "2026-10-02T10:00:00.000Z",
        payoutActions: { canRecordCash: true, canRecordTransfer: false },
      },
    ],
    completed: [
      {
        id: "c1",
        orderId: "o3",
        accrualType: "bonus",
        counterpartyId: "pro-1",
        counterpartyName: "Beta Pro",
        amount: completedPayableAmount,
        basis: "Сертификат RC-3",
        status: "PAID",
        createdAt: "2026-10-01T10:00:00.000Z",
        paidAt: "2026-10-05T10:00:00.000Z",
        direction: "payable",
      },
    ],
  };
}

const SCOPE = "wallet:preview-refresh";

describe("SpecialistSettlementsWorkspace previewData refresh", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchSettlementPeriod).mockResolvedValue(settlementPeriodAcceptanceFixture());
  });

  it("keeps сверка за период open when previewData identity changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <SpecialistSettlementsWorkspace previewData={previewFixture(40)} scopeKey={SCOPE} />,
    );
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    expect(screen.getByRole("heading", { name: /сверка за период/i })).toBeInTheDocument();
    expect(await screen.findByTestId("reconciliation-balance")).toBeInTheDocument();

    rerender(
      <SpecialistSettlementsWorkspace
        previewData={previewFixture(99, 199)}
        scopeKey={SCOPE}
      />,
    );

    await waitFor(() => expect(screen.getByTestId("reconciliation-balance")).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: /сверка за период/i })).toBeInTheDocument();
    expect(screen.queryByText(/^Партнёры$/)).toBeNull();
  });

  it("keeps partner history when previewData identity changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <SpecialistSettlementsWorkspace
        previewData={previewFixture(40)}
        scopeKey={SCOPE}
        skipOverview
      />,
    );
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /^Я должен$/ }));
    await user.click(screen.getByTestId("specialist-partner-group-pro-1"));
    await user.click(screen.getByRole("button", { name: /история партнёра/i }));
    expect(
      screen.getByRole("heading", { name: /история партнёра \(завершённые\)/i }),
    ).toBeInTheDocument();

    rerender(
      <SpecialistSettlementsWorkspace
        previewData={previewFixture(88, 199)}
        scopeKey={SCOPE}
        skipOverview
      />,
    );

    await waitFor(() => expect(screen.getByText(/199 ₽/)).toBeInTheDocument());
    expect(
      screen.getByRole("heading", { name: /история партнёра \(завершённые\)/i }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("specialist-partner-group-pro-1")).toBeNull();
  });

  it("keeps payable direction in accruals shell when previewData identity changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <SpecialistSettlementsWorkspace
        previewData={previewFixture(40)}
        scopeKey={SCOPE}
        skipOverview
        payableDirectionLabel="Я должен"
      />,
    );
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /^Я должен$/ }));
    expect(await screen.findByText(/^Партнёры$/)).toBeInTheDocument();
    expect(screen.getByText("Beta Pro")).toBeInTheDocument();

    rerender(
      <SpecialistSettlementsWorkspace
        previewData={previewFixture(77)}
        scopeKey={SCOPE}
        skipOverview
        payableDirectionLabel="Я должен"
      />,
    );

    await waitFor(() =>
      expect(screen.getByTestId("specialist-partner-group-pro-1")).toHaveTextContent(/77/),
    );
    expect(screen.getByText(/^Партнёры$/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /сверка за период/i })).toBeNull();
  });

  it("resets drill-down when scopeKey changes with the same preview snapshot", async () => {
    const user = userEvent.setup();
    const snapshot = previewFixture(40);
    const { rerender } = render(
      <SpecialistSettlementsWorkspace previewData={snapshot} scopeKey={SCOPE} skipOverview />,
    );
    await screen.findByTestId("specialist-settlements-workspace");
    await user.click(screen.getByRole("button", { name: /сверка за период/i }));
    expect(screen.getByRole("heading", { name: /сверка за период/i })).toBeInTheDocument();

    rerender(
      <SpecialistSettlementsWorkspace previewData={snapshot} scopeKey="wallet:other" skipOverview />,
    );

    await waitFor(() => expect(screen.getByText(/^Партнёры$/)).toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: /сверка за период/i })).toBeNull();
  });
});