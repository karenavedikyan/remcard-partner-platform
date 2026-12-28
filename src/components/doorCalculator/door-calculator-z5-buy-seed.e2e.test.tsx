/**
 * @vitest-environment jsdom
 * З-5: цены продавца подставляются в вид «Закупка».
 */
import {
  fetchDoorQuoteMock,
  probeDoorQuotesMock,
} from "./door-calculator-vitest-mocks";
import "./door-calculator-vitest-mocks";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { writeDoorPurchaseBuySeed } from "@/lib/organization-door-purchases/buy-seed";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams("view=buy"),
  usePathname: () => "/doors-calculator",
}));

const model: DoorCatalogModel = {
  id: "i1",
  name: "Скандинавия",
  maker: "Тандор",
  price: 9800,
  purchasePrice: 6100,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

const accessories: DoorAccessoryCatalogItem[] = [
  { kind: "box", name: "Короб тест", price: 1200, purchasePrice: 780 },
  { kind: "hinge", name: "Петля А", price: 210, purchasePrice: 111 },
];

const prices = {
  blade: 9800,
  box: 1200,
  hinge: 210,
  nal: 580,
  d100: 890,
  handle: 1500,
  lock: 900,
};

const QUOTE_ID = "dq-z5-seed";

function baseSession(): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
    step: 4,
    cur: 0,
    modelId: "i1",
    manual: { on: false, name: "", maker: "" },
    prices,
    pricesFor: "i1",
    accessoryPicks: { box: "Короб тест", hinge: "Петля А" },
    disc: "",
    share: true,
    obj: { client: "Клиент", phone: "", address: "" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

describe("door calculator buy seed from seller", () => {
  beforeEach(() => {
    clearDoorWizardSession();
    writeDoorWizardSession(baseSession());
    writeDoorPurchaseBuySeed(QUOTE_ID, { box: "800", hinge: "120" });
    probeDoorQuotesMock.mockResolvedValue("allowed");
    fetchDoorQuoteMock.mockImplementation(async (id: string) => ({
      item: {
        id,
        client: "Клиент",
        title: "Двери",
        meta: "",
        total: 10000,
        status: "quote" as const,
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        state: baseSession(),
      },
    }));
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    clearDoorWizardSession();
  });

  it("applies seller unit prices on buy view", async () => {
    render(
      <DoorCalculatorWizard
        context="lk"
        initialQuoteId={QUOTE_ID}
        initialResultView="buy"
        catalog={[model]}
        accessories={accessories}
        doorRates={[]}
        doorRatesLoad={{ status: "ready", canEdit: true }}
        catalogLoad={{ status: "ready" }}
        accessoriesLoad={{ status: "ready" }}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("door-result-view-buy")).toHaveClass("is-on"));
    const boxRow = await screen.findByTestId("door-purchase-row-box");
    await waitFor(() =>
      expect((within(boxRow).getByTestId("door-purchase-unit") as HTMLInputElement).value).toBe(
        "800",
      ),
    );
    const hingeRow = screen.getByTestId("door-purchase-row-hinge");
    expect((within(hingeRow).getByTestId("door-purchase-unit") as HTMLInputElement).value).toBe(
      "120",
    );
  });
});