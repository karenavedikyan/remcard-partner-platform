/**
 * @vitest-environment jsdom
 * В-2: первый кадр LK-калькулятора со строкой вкладок и верным счётчиком.
 */
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DoorCalculatorLkWizard } from "./DoorCalculatorLkWizard";
import {
  rememberDoorQuotesMineList,
  rememberDoorQuotesProbe,
  resetDoorQuotesLkPageMemoryForTests,
} from "@/lib/organization-door-quotes/lk-page-memory";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

const probeMock = vi.fn();
const mineMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeMock(),
  fetchOrganizationDoorQuotesMine: () => mineMock(),
}));

vi.mock("@/components/doorCalculator/usePartnerDoorCatalogModels", () => ({
  usePartnerDoorCatalogModels: () => ({
    models: [
      {
        id: "i1",
        name: "Скандинавия",
        maker: "Тандор",
        price: 9800,
        blades: [{ w: 800, from: 851, to: 940 }],
        section: "inter",
      },
    ],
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
    canEdit: false,
    errorMessage: null,
    reload: vi.fn(),
  }),
}));

const mineItems: OrganizationDoorQuoteListItem[] = [
  {
    id: "a",
    client: "",
    title: "T",
    meta: "m",
    total: 1,
    status: "draft",
    orderNo: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "b",
    client: "",
    title: "T",
    meta: "m",
    total: 1,
    status: "draft",
    orderNo: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "c",
    client: "",
    title: "T",
    meta: "m",
    total: 1,
    status: "quote",
    orderNo: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "d",
    client: "",
    title: "T",
    meta: "m",
    total: 1,
    status: "draft",
    orderNo: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("DoorCalculatorLkWizard calc first frame (В-2)", () => {
  beforeEach(() => {
    resetDoorQuotesLkPageMemoryForTests();
    probeMock.mockReset();
    mineMock.mockReset();
    probeMock.mockResolvedValue("allowed");
    mineMock.mockResolvedValue({ items: mineItems, canManageOrders: true });
  });

  it("shows loading until probe and mine settle; then step 1 with tabs and count", async () => {
    let probeResolve!: (v: "allowed") => void;
    let mineResolve!: (v: {
      items: OrganizationDoorQuoteListItem[];
      canManageOrders: boolean;
    }) => void;
    probeMock.mockImplementation(
      () =>
        new Promise<"allowed">((r) => {
          probeResolve = r;
        }),
    );
    mineMock.mockImplementation(
      () =>
        new Promise<{ items: OrganizationDoorQuoteListItem[]; canManageOrders: boolean }>((r) => {
          mineResolve = r;
        }),
    );

    render(<DoorCalculatorLkWizard />);

    expect(screen.getByTestId("door-calc-lk-loading")).toHaveTextContent("Загрузка…");
    expect(screen.queryByTestId("door-calculator-wizard")).toBeNull();
    expect(screen.queryByTestId("ch-tab-calc")).toBeNull();
    expect(screen.queryByRole("heading", { name: /Сколько проёмов/i })).toBeNull();

    probeResolve("allowed");
    await waitFor(() => expect(mineMock).toHaveBeenCalled());
    expect(screen.getByTestId("door-calc-lk-loading")).toBeInTheDocument();

    mineResolve({ items: mineItems, canManageOrders: true });

    await waitFor(() => expect(screen.getByTestId("door-calculator-wizard")).toBeInTheDocument());
    expect(screen.queryByTestId("door-calc-lk-loading")).toBeNull();
    expect(screen.getByTestId("ch-tab-calc")).toBeInTheDocument();
    expect(screen.getByTestId("ch-tab-journal")).toHaveTextContent("Мои расчёты · 4");
    expect(screen.getByRole("heading", { name: /Сколько проёмов/i })).toBeInTheDocument();
  });

  it("paints immediately when quotes desk already hydrated page memory", async () => {
    rememberDoorQuotesProbe("allowed");
    rememberDoorQuotesMineList({ items: mineItems, canManageOrders: true });

    render(<DoorCalculatorLkWizard />);

    expect(screen.queryByTestId("door-calc-lk-loading")).toBeNull();
    expect(screen.getByTestId("ch-tab-journal")).toHaveTextContent("Мои расчёты · 4");
    expect(screen.getByRole("heading", { name: /Сколько проёмов/i })).toBeInTheDocument();
    await waitFor(() => expect(probeMock).toHaveBeenCalled());
    await waitFor(() => expect(mineMock).toHaveBeenCalled());
  });
});