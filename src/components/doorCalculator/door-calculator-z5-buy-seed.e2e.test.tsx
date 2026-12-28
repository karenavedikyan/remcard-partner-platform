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
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { writeDoorPurchaseBuySeed } from "@/lib/organization-door-purchases/buy-seed";
import {
  DOOR_PURCHASE_COPY_TOAST_MS,
  DOOR_PURCHASE_COPY_TOAST_TEXT,
} from "./door-purchase-copy-toast";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import * as copyToClipboardMod from "@/components/ui/copyToClipboard";
import { DEFAULT_COPY_ERROR_MESSAGE } from "@/components/ui/useCopyToClipboard";
import { measureDoorPurchaseCopyToastBottomPx } from "./useDoorPurchaseCopyToastBottom";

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

function stubClipboardOk() {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn(async () => undefined) },
  });
}

const TOAST_BAR_PANEL_RECT = { top: 712, height: 88 };

function stubVisibleBarPanelBoundingRect(
  rect: { top: number; height: number } = TOAST_BAR_PANEL_RECT,
) {
  const panel = document.querySelector<HTMLElement>("#bar > .bar");
  if (!panel) {
    throw new Error("visible bar panel #bar > .bar not found");
  }
  const full: DOMRect = {
    top: rect.top,
    left: 0,
    right: 400,
    bottom: rect.top + rect.height,
    width: 400,
    height: rect.height,
    x: 0,
    y: rect.top,
    toJSON: () => ({}),
  };
  return vi.spyOn(panel, "getBoundingClientRect").mockReturnValue(full);
}

function installDoorPurchaseFetch() {
  const origFetch = global.fetch.bind(global);
  vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.includes("/api/remcard")) return origFetch(input, init);
    const path = url.replace(/^.*\/api\/remcard/, "");
    if (path === "/api/pro/organization/door-quotes" && (!init?.method || init.method === "GET")) {
      return new Response(JSON.stringify({ items: [], canManageOrders: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (path === `/api/pro/organization/door-quotes/${QUOTE_ID}` && init?.method !== "POST") {
      return new Response(
        JSON.stringify({
          item: {
            id: QUOTE_ID,
            client: "Клиент",
            title: "Двери",
            meta: "",
            total: 10000,
            status: "draft",
            orderNo: null,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
            state: baseSession(),
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (path === "/api/pro/organization/door-purchases" && init?.method === "POST") {
      const body = JSON.parse(String(init.body ?? "{}")) as { send?: boolean };
      return new Response(
        JSON.stringify({
          item: {
            id: "dp-1",
            quoteId: QUOTE_ID,
            orderNo: null,
            client: "Клиент",
            seller: "",
            status: body.send ? "sent" : "draft",
            title: "Двери",
            lines: [],
            total: 0,
            date: "2026-01-01",
            token: body.send ? "tok-z7" : null,
            answer: null,
            invoice: null,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ error: "unhandled", path }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  });
}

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

  it("keeps seller blade price when catalog loads after the quote", async () => {
    writeDoorPurchaseBuySeed(QUOTE_ID, { blade800: "1000", box: "800", hinge: "120" });
    const { rerender } = render(
      <DoorCalculatorWizard
        context="lk"
        initialQuoteId={QUOTE_ID}
        initialResultView="buy"
        catalog={[]}
        accessories={accessories}
        doorRates={[]}
        doorRatesLoad={{ status: "ready", canEdit: true }}
        catalogLoad={{ status: "loading" }}
        accessoriesLoad={{ status: "ready" }}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("door-result-view-buy")).toHaveClass("is-on"));
    const bladeRow = await screen.findByTestId("door-purchase-row-blade800");
    await waitFor(() =>
      expect((within(bladeRow).getByTestId("door-purchase-unit") as HTMLInputElement).value).toBe(
        "1000",
      ),
    );
    rerender(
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
    await waitFor(() => {
      const bladeRowAfter = screen.getByTestId("door-purchase-row-blade800");
      expect(
        (within(bladeRowAfter).getByTestId("door-purchase-unit") as HTMLInputElement).value,
      ).toBe("1000");
    });
    const bladeRowAfter = screen.getByTestId("door-purchase-row-blade800");
    expect(
      (within(bladeRowAfter).getByTestId("door-purchase-unit") as HTMLInputElement).value,
    ).not.toBe("6100");
  });

  it("closes seller dialog and shows toast after copy link succeeds", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
    stubClipboardOk();
    installDoorPurchaseFetch();
    writeDoorWizardSession(baseSession());
    render(
      <DoorCalculatorWizard
        context="lk"
        initialQuoteId={QUOTE_ID}
        catalog={[model]}
        catalogLoad={{ status: "ready" }}
        accessories={accessories}
        accessoriesLoad={{ status: "ready" }}
        doorRates={[]}
        doorRatesLoad={{ status: "ready", canEdit: true }}
      />,
    );
    await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy());
    const user = userEvent.setup();
    await user.click(screen.getByTestId("door-result-view-buy"));
    await user.click(screen.getByTestId("door-purchase-seller-open"));
    const dialog = await screen.findByTestId("door-purchase-seller-dialog");
    await waitFor(() =>
      expect(within(dialog).getByTestId("door-purchase-copy-link")).not.toBeDisabled(),
    );
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    stubVisibleBarPanelBoundingRect();
    await user.click(within(dialog).getByTestId("door-purchase-copy-link"));
    await waitFor(() => expect(dialog).not.toBeVisible());
    const toast = screen.getByTestId("door-purchase-copy-say");
    expect(toast.textContent).toBe(DOOR_PURCHASE_COPY_TOAST_TEXT);
    expect(toast).toHaveClass("dw-purchase-copy-toast");
    const expectedBottom = measureDoorPurchaseCopyToastBottomPx();
    expect(expectedBottom).toBe(98);
    await waitFor(() =>
      expect((toast as HTMLElement).style.bottom).toBe(`${expectedBottom}px`),
    );
    vi.unstubAllEnvs();
  });

  it("toast disappears after a few seconds", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
    stubClipboardOk();
    installDoorPurchaseFetch();
    writeDoorWizardSession(baseSession());
    render(
      <DoorCalculatorWizard
        context="lk"
        initialQuoteId={QUOTE_ID}
        catalog={[model]}
        catalogLoad={{ status: "ready" }}
        accessories={accessories}
        accessoriesLoad={{ status: "ready" }}
        doorRates={[]}
        doorRatesLoad={{ status: "ready", canEdit: true }}
      />,
    );
    await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy());
    const user = userEvent.setup();
    await user.click(screen.getByTestId("door-result-view-buy"));
    await user.click(screen.getByTestId("door-purchase-seller-open"));
    const dialog = await screen.findByTestId("door-purchase-seller-dialog");
    await waitFor(() =>
      expect(within(dialog).getByTestId("door-purchase-copy-link")).not.toBeDisabled(),
    );
    await user.click(within(dialog).getByTestId("door-purchase-copy-link"));
    await waitFor(() => expect(screen.getByTestId("door-purchase-copy-say")).toBeTruthy());
    await waitFor(() => expect(screen.queryByTestId("door-purchase-copy-say")).toBeNull(), {
      timeout: DOOR_PURCHASE_COPY_TOAST_MS + 500,
    });
    vi.unstubAllEnvs();
  });

  it("keeps dialog open with visible error when clipboard refuses", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
    vi.spyOn(copyToClipboardMod, "copyToClipboard").mockResolvedValue("error");
    installDoorPurchaseFetch();
    writeDoorWizardSession(baseSession());
    render(
      <DoorCalculatorWizard
        context="lk"
        initialQuoteId={QUOTE_ID}
        catalog={[model]}
        catalogLoad={{ status: "ready" }}
        accessories={accessories}
        accessoriesLoad={{ status: "ready" }}
        doorRates={[]}
        doorRatesLoad={{ status: "ready", canEdit: true }}
      />,
    );
    await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy());
    const user = userEvent.setup();
    await user.click(screen.getByTestId("door-result-view-buy"));
    await user.click(screen.getByTestId("door-purchase-seller-open"));
    const dialog = await screen.findByTestId("door-purchase-seller-dialog");
    await waitFor(() =>
      expect(within(dialog).getByTestId("door-purchase-copy-link")).not.toBeDisabled(),
    );
    await user.click(within(dialog).getByTestId("door-purchase-copy-link"));
    await waitFor(() =>
      expect(within(dialog).getByTestId("door-purchase-seller-error").textContent).toBe(
        DEFAULT_COPY_ERROR_MESSAGE,
      ),
    );
    expect(within(dialog).getAllByText(DEFAULT_COPY_ERROR_MESSAGE)).toHaveLength(1);
    expect(dialog).toBeVisible();
    expect(screen.queryByTestId("door-purchase-copy-say")).toBeNull();
    vi.unstubAllEnvs();
  });
});