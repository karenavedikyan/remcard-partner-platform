/**
 * @vitest-environment jsdom
 * З-4: заявка продавцу из вида «Закупка».
 */
import "./door-calculator-vitest-mocks";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import { decodeOfferPayload } from "@/lib/doorCalculator/offer";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { doorPurchasePublicUrl } from "@/lib/organization-door-purchases/public-url";
import {
  fetchDoorQuoteMock,
  postDoorPurchaseMock,
  postDoorQuoteMock,
  probeDoorQuotesMock,
} from "./door-calculator-vitest-mocks";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { DoorOfferPage } from "./DoorOfferPage";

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
    obj: { client: "Клиент Тест", phone: "+7 900", address: "Москва" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

async function mountBuyView() {
  clearDoorWizardSession();
  writeDoorWizardSession(baseSession());
  render(
    <DoorCalculatorWizard
      context="lk"
      catalog={[model]}
      catalogLoad={{ status: "ready" }}
      accessories={accessories}
      accessoriesLoad={{ status: "ready" }}
      doorRates={[]}
      doorRatesLoad={{ status: "ready", canEdit: true }}
      initialQuoteId="dq-z4"
    />,
  );
  await waitFor(() => expect(screen.getByRole("heading", { name: /Расчёт готов/i })).toBeTruthy());
  const user = userEvent.setup();
  await user.click(screen.getByTestId("door-result-view-buy"));
  await waitFor(() => expect(screen.getByTestId("door-purchase-bar-summary")).toBeTruthy());
  return user;
}

async function openSellerDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByTestId("door-purchase-seller-open"));
  const dialog = await screen.findByTestId("door-purchase-seller-dialog");
  await waitFor(() =>
    expect(within(dialog).getByTestId("door-purchase-send-link")).not.toBeDisabled(),
  );
  return dialog;
}

describe("door calculator Z-4 seller request", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
    probeDoorQuotesMock.mockResolvedValue("allowed");
    postDoorQuoteMock.mockImplementation(async (body: { state?: Record<string, unknown> }) => ({
      locked: false,
      item: {
        id: "dq-z4",
        client: "Клиент Тест",
        title: "Двери и проёмы",
        meta: "1 проём",
        total: 10000,
        status: "draft",
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        state: body.state,
      },
    }));
    fetchDoorQuoteMock.mockImplementation(async (id: string) => ({
      item: {
        id,
        client: "Клиент Тест",
        title: "Двери и проёмы",
        meta: "1 проём",
        total: 10000,
        status: "draft",
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        state: baseSession(),
      },
    }));
    postDoorPurchaseMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    postDoorPurchaseMock.mockClear();
    postDoorQuoteMock.mockClear();
    vi.unstubAllEnvs();
  });

  it("buy bar hides PDF and quote actions", async () => {
    await mountBuyView();
    expect(screen.queryByTestId("door-quote-save")).toBeNull();
    expect(screen.queryByRole("link", { name: /Предложение PDF/i })).toBeNull();
    expect(screen.getByTestId("door-purchase-seller-open")).toBeTruthy();
  });

  it("send returns link; resend updates same purchase", async () => {
    const user = await mountBuyView();
    const dialog = await openSellerDialog(user);
    await user.type(within(dialog).getByTestId("door-purchase-seller"), "Оптовик");
    postDoorPurchaseMock.mockResolvedValueOnce({
      item: {
        id: "dp-1",
        quoteId: "dq-z4",
        orderNo: null,
        client: "Клиент Тест",
        seller: "Оптовик",
        status: "sent",
        title: "Двери и проёмы",
        lines: [],
        total: null,
        date: "2026-01-01",
        token: "tok-send-1",
        answer: null,
        invoice: null,
      },
    });
    await user.click(within(dialog).getByTestId("door-purchase-send-link"));
    await waitFor(() => expect(postDoorPurchaseMock).toHaveBeenCalledTimes(1));
    const expected = doorPurchasePublicUrl("tok-send-1");
    await waitFor(() =>
      expect((within(dialog).getByTestId("door-purchase-public-url") as HTMLInputElement).value).toBe(
        expected,
      ),
    );
    postDoorPurchaseMock.mockResolvedValueOnce({
      item: {
        id: "dp-1",
        quoteId: "dq-z4",
        orderNo: null,
        client: "Клиент Тест",
        seller: "Оптовик",
        status: "sent",
        title: "Двери и проёмы",
        lines: [],
        total: null,
        date: "2026-01-01",
        token: "tok-send-2",
        answer: null,
        invoice: null,
      },
    });
    await user.click(within(dialog).getByTestId("door-purchase-send-link"));
    await waitFor(() => expect(postDoorPurchaseMock).toHaveBeenCalledTimes(2));
    expect(postDoorPurchaseMock.mock.calls.every((c) => c[0]?.send === true)).toBe(true);
    const ids = postDoorPurchaseMock.mock.calls.map((c) => c[0]?.quoteId);
    expect(new Set(ids)).toEqual(new Set(["dq-z4"]));
  });

  it("seller request document has no sale prices", async () => {
    postDoorPurchaseMock.mockResolvedValue({
      item: {
        id: "dp-draft",
        quoteId: "dq-z4",
        orderNo: null,
        client: "Клиент Тест",
        seller: "Поставщик",
        status: "draft",
        title: "Двери и проёмы",
        lines: [],
        total: null,
        date: "2026-01-01",
        token: null,
        answer: null,
        invoice: null,
      },
    });
    const user = await mountBuyView();
    const dialog = await openSellerDialog(user);
    await user.type(within(dialog).getByTestId("door-purchase-seller"), "Поставщик");
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    await user.click(within(dialog).getByTestId("door-purchase-open-draft"));
    await waitFor(() => expect(openSpy).toHaveBeenCalled());
    const href = String(openSpy.mock.calls[0]?.[0] ?? "");
    const hash = href.split("#")[1] ?? "";
    const payload = decodeOfferPayload(hash);
    expect(payload?.doc).toBe("seller_request");
    expect(payload?.rows).toEqual([]);
    openSpy.mockRestore();

    cleanup();
    const b64 = hash;
    window.location.hash = b64;
    render(<DoorOfferPage context="lk" initialPartner={null} />);
    await waitFor(() => expect(screen.getByTestId("door-seller-request-doc")).toBeTruthy());
    const doc = screen.getByTestId("door-seller-request-doc");
    expect(doc.textContent).not.toMatch(/Цена за шт|9800|9[\s\u00a0]?800/);
    expect(within(doc).getByTestId("door-seller-request-lines").textContent).toMatch(/Короб|шт/);
  });

  it("hideMe hides customer and partner blocks in document", async () => {
    postDoorPurchaseMock.mockResolvedValue({
      item: {
        id: "dp-draft",
        quoteId: "dq-z4",
        orderNo: null,
        client: "Клиент Тест",
        seller: "",
        status: "draft",
        title: "Двери и проёмы",
        lines: [],
        total: null,
        date: "2026-01-01",
        token: null,
        answer: null,
        invoice: null,
      },
    });
    const user = await mountBuyView();
    const dialog = await openSellerDialog(user);
    await user.click(within(dialog).getByTestId("door-purchase-hide-me"));
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    await user.click(within(dialog).getByTestId("door-purchase-open-draft"));
    await waitFor(() => expect(openSpy).toHaveBeenCalled());
    const hash = String(openSpy.mock.calls[0]?.[0] ?? "").split("#")[1] ?? "";
    openSpy.mockRestore();
    cleanup();
    window.location.hash = hash;
    render(<DoorOfferPage context="lk" initialPartner={{ company: "Орг", manager: "Иван", phone: "+7", messenger: "", email: "", site: "", address: "", note: "", logo: "" }} />);
    await waitFor(() => expect(screen.getByTestId("door-seller-request-doc")).toBeTruthy());
    expect(screen.queryByTestId("door-seller-request-customer")).toBeNull();
    expect(screen.queryByTestId("door-seller-request-partner")).toBeNull();
  });
});