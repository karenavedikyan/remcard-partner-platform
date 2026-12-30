/**
 * @vitest-environment jsdom
 * Отложенное открытие вкладки «Заявка продавцу» (Safari / встроенные браузеры).
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { queryDoorCalcStep4Ready, waitForDoorCalcStep4 } from './door-calculator-test-helpers';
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
import { DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE } from "@/lib/open-deferred-document-tab";
import { doorPurchasePublicUrl } from "@/lib/organization-door-purchases/public-url";
import { doorQuoteWirePersonFields } from "@/lib/organization-door-quotes/test-fixtures";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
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
];

const prices = { blade: 9800, box: 1200, nal: 580, d100: 890 };
const QUOTE_ID = "dq-deferred-tab";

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
    accessoryPicks: { box: "Короб тест" },
    disc: "",
    share: true,
    obj: { client: "Клиент", phone: "+7", address: "" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

type PurchasePostBody = { quoteId: string; send: boolean };

function mockDocumentTab() {
  const tab = {
    closed: false,
    opener: window as Window | null,
    location: { href: "about:blank" },
    close: vi.fn(() => {
      tab.closed = true;
    }),
  };
  return tab;
}

function installFetch(opts: { draftToken?: string | null; blockUntil?: () => Promise<void> }) {
  const purchasePosts: PurchasePostBody[] = [];
  const draftToken = opts.draftToken === undefined ? "tok-draft-1" : opts.draftToken;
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
            title: "Двери и проёмы",
            meta: "1 проём",
            total: 10000,
            phone: "",
            noCalc: false,
            status: "draft",
            orderNo: null,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
            ...doorQuoteWirePersonFields,
            state: baseSession(),
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (path === "/api/pro/organization/door-quotes" && init?.method === "POST") {
      const body = JSON.parse(String(init.body ?? "{}"));
      return new Response(
        JSON.stringify({
          locked: false,
          item: {
            id: QUOTE_ID,
            client: body.client ?? "Клиент",
            title: "Двери и проёмы",
            meta: "1 проём",
            total: body.total ?? 10000,
            phone: "",
            noCalc: false,
            status: "draft",
            orderNo: null,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
            ...doorQuoteWirePersonFields,
            state: body.state ?? baseSession(),
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (path === "/api/pro/organization/door-purchases" && init?.method === "POST") {
      if (opts.blockUntil) await opts.blockUntil();
      const body = JSON.parse(String(init.body ?? "{}")) as PurchasePostBody;
      purchasePosts.push(body);
      const token = body.send ? "tok-sent" : draftToken;
      return new Response(
        JSON.stringify({
          item: {
            id: "dp-1",
            quoteId: QUOTE_ID,
            token,
            status: body.send ? "sent" : "draft",
            seller: "",
            title: "",
            lines: [],
            total: 0,
            date: "2026-01-01",
            orderNo: null,
            client: "",
            answer: null,
            invoice: null,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ error: "unhandled", path }), { status: 404 });
  });
  return { purchasePosts };
}

async function openSellerDialog() {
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
      initialQuoteId={QUOTE_ID}
    />,
  );
  await waitForDoorCalcStep4();
  const user = userEvent.setup();
  await user.click(screen.getByTestId("door-result-view-buy"));
  await waitFor(() => expect(screen.getByTestId("door-purchase-bar-summary")).toBeTruthy());
  await user.click(screen.getByTestId("door-purchase-seller-open"));
  const dialog = await screen.findByTestId("door-purchase-seller-dialog");
  await waitFor(() =>
    expect(within(dialog).getByTestId("door-purchase-copy-link")).not.toBeDisabled(),
  );
  return { user, dialog };
}

function prepareApi(opts: Parameters<typeof installFetch>[0]) {
  vi.restoreAllMocks();
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
  installFetch(opts);
}

describe("DoorPurchaseSellerDialog open draft tab", () => {
  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("открывает вкладку до ответа сервера, затем задаёт адрес; при ошибке закрывает", async () => {
    let releasePurchase!: () => void;
    const purchaseGate = new Promise<void>((resolve) => {
      releasePurchase = resolve;
    });
    prepareApi({ blockUntil: () => purchaseGate });
    const tab = mockDocumentTab();
    const openSpy = vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);

    const { user, dialog } = await openSellerDialog();
    const clickPromise = user.click(within(dialog).getByTestId("door-purchase-open-draft"));

    await waitFor(() => expect(openSpy).toHaveBeenCalledWith("about:blank", "_blank"));
    expect(tab.opener).toBeNull();
    expect(tab.location.href).toBe("about:blank");

    releasePurchase();
    await clickPromise;
    await waitFor(() => expect(tab.location.href).toMatch(/\/doors-calculator\/offer#/));
    const payload = decodeOfferPayload(tab.location.href.split("#")[1] ?? "");
    expect(payload?.doc).toBe("seller_request");
    expect(payload?.link).toBe(doorPurchasePublicUrl("tok-draft-1"));
    expect(tab.close).not.toHaveBeenCalled();

    cleanup();
    clearDoorWizardSession();
    localStorage.clear();
    sessionStorage.clear();
    prepareApi({ draftToken: null });
    const tabErr = mockDocumentTab();
    vi.spyOn(window, "open").mockReturnValue(tabErr as unknown as Window);
    const { user: user2, dialog: dialog2 } = await openSellerDialog();
    await user2.click(within(dialog2).getByTestId("door-purchase-open-draft"));
    await waitFor(() =>
      expect(within(dialog2).getByTestId("door-purchase-seller-error").textContent).toMatch(
        /Сервер не вернул ссылку на заявку/,
      ),
    );
    expect(tabErr.close).toHaveBeenCalledTimes(1);

    cleanup();
    clearDoorWizardSession();
    localStorage.clear();
    sessionStorage.clear();
    prepareApi({});
    vi.spyOn(window, "open").mockReturnValue(null);
    const { user: user3, dialog: dialog3 } = await openSellerDialog();
    await user3.click(within(dialog3).getByTestId("door-purchase-open-draft"));
    await waitFor(() =>
      expect(within(dialog3).getByTestId("door-purchase-seller-error").textContent).toBe(
        DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE,
      ),
    );
  });
});