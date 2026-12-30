/**
 * @vitest-environment jsdom
 * З-4: заявка продавцу из вида «Закупка» (только global fetch).
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { queryDoorCalcStep4Ready, waitForDoorCalcStep4 } from './door-calculator-test-helpers';
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import { decodeOfferPayload } from "@/lib/doorCalculator/offer";
import {
  doorSellerRequestPrivacyKey,
  readDoorSellerRequestPrivacy,
} from "@/lib/doorCalculator/door-seller-request-privacy";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { doorPurchasePublicUrl } from "@/lib/organization-door-purchases/public-url";
import { doorQuoteWirePersonFields } from "@/lib/organization-door-quotes/test-fixtures";
import { DoorCalculatorWizard } from "./DoorCalculatorWizard";
import { DoorOfferPage } from "./DoorOfferPage";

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

const QUOTE_ID = "dq-z4";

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

type PurchasePostBody = {
  quoteId: string;
  seller: string;
  hideMe: boolean;
  send: boolean;
};

function purchaseItem(token: string | null, status: "draft" | "sent") {
  return {
    id: "dp-1",
    quoteId: QUOTE_ID,
    orderNo: null,
    client: "Клиент Тест",
    seller: "Оптовик",
    status,
    title: "Двери и проёмы",
    lines: [{ k: "box", name: "Короб тест", unit: "шт", qty: 3, est: 780 }],
    total: 2340,
    date: "2026-01-01",
    token,
    answer: null,
    invoice: null,
  };
}

function installDoorApiFetch() {
  const purchasePosts: PurchasePostBody[] = [];
  const origFetch = global.fetch.bind(global);
  const fetchMock = vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.includes("/api/remcard")) {
      return origFetch(input, init);
    }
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
            client: "Клиент Тест",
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
            client: body.client ?? "Клиент Тест",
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
      const body = JSON.parse(String(init.body ?? "{}")) as PurchasePostBody;
      purchasePosts.push(body);
      const token = body.send ? `tok-send-${purchasePosts.length}` : `tok-draft-${purchasePosts.length}`;
      return new Response(
        JSON.stringify({
          item: purchaseItem(token, body.send ? "sent" : "draft"),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ error: "unhandled", path }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  });
  return { fetchMock, purchasePosts };
}

async function mountBuyView(opts?: { keepPrivacy?: boolean }) {
  clearDoorWizardSession();
  if (!opts?.keepPrivacy) {
    localStorage.removeItem(doorSellerRequestPrivacyKey(QUOTE_ID));
  }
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
  return user;
}

async function openSellerDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByTestId("door-purchase-seller-open"));
  const dialog = await screen.findByTestId("door-purchase-seller-dialog");
  await waitFor(() =>
    expect(within(dialog).getByTestId("door-purchase-copy-link")).not.toBeDisabled(),
  );
  return dialog;
}

describe("door calculator Z-4 seller request", () => {
  let purchasePosts: PurchasePostBody[] = [];

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
    const installed = installDoorApiFetch();
    purchasePosts = installed.purchasePosts;
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("dialog has seller field and exactly two actions", async () => {
    const user = await mountBuyView();
    const dialog = await openSellerDialog(user);
    expect(within(dialog).getByRole("heading", { name: "Заявка продавцу" })).toBeTruthy();
    expect(within(dialog).getByTestId("door-purchase-seller-meta").textContent).toMatch(
      /Двери и проёмы · позиций:/,
    );
    expect(within(dialog).getByTestId("door-purchase-seller-lock").textContent).toMatch(
      /Цены и прибыль остаются у вас/,
    );
    expect(within(dialog).getByPlaceholderText("Магазин или компания")).toBeTruthy();
    expect(within(dialog).getByTestId("door-purchase-seller")).toBeTruthy();
    expect(within(dialog).getByTestId("door-purchase-open-draft")).toBeTruthy();
    expect(within(dialog).getByTestId("door-purchase-copy-link")).toBeTruthy();
    expect(within(dialog).queryByTestId("door-purchase-send-link")).toBeNull();
    expect(within(dialog).queryByTestId("door-purchase-hide-me")).toBeNull();
  });

  it("copy link sends hideMe from document privacy for partner section", async () => {
    const user = await mountBuyView();
    const dialog = await openSellerDialog(user);
    await user.type(within(dialog).getByTestId("door-purchase-seller"), "Оптовик");

    const tab = mockDocumentTab();
    vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    await user.click(within(dialog).getByTestId("door-purchase-open-draft"));
    await waitFor(() => expect(tab.location.href).toMatch(/\/doors-calculator\/offer#/));
    const hash = tab.location.href.split("#")[1] ?? "";

    const offerHost = document.createElement("div");
    document.body.appendChild(offerHost);
    window.location.hash = hash;
    render(
      <DoorOfferPage
        context="lk"
        initialPartner={{
          company: "Орг",
          manager: "Иван",
          phone: "+7",
          messenger: "",
          email: "",
          site: "",
          address: "",
          note: "",
          logo: "",
        }}
      />,
      { container: offerHost },
    );
    await waitFor(() => expect(within(offerHost).getByTestId("door-seller-request-doc")).toBeTruthy());
    await user.click(within(offerHost).getByTestId("door-seller-request-toggle-partner"));
    expect(readDoorSellerRequestPrivacy(QUOTE_ID)?.showPartner).toBe(false);

    sessionStorage.clear();
    expect(readDoorSellerRequestPrivacy(QUOTE_ID)?.showPartner).toBe(false);

    await user.click(within(dialog).getByTestId("door-purchase-copy-link"));
    await waitFor(() => expect(purchasePosts.some((p) => p.send === true)).toBe(true));
    const sent = purchasePosts.find((p) => p.send === true);
    expect(sent?.hideMe).toBe(true);
    expect(sent?.quoteId).toBe(QUOTE_ID);
    expect(doorPurchasePublicUrl("tok-send-1")).toMatch(/zakupka\/tok-send-1/);
  });

  it("seller request document has no sale prices and opens after draft save", async () => {
    const user = await mountBuyView();
    const dialog = await openSellerDialog(user);
    const tab = mockDocumentTab();
    vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    await user.click(within(dialog).getByTestId("door-purchase-open-draft"));
    await waitFor(() => expect(tab.location.href).toMatch(/\/doors-calculator\/offer#/));
    const payload = decodeOfferPayload(tab.location.href.split("#")[1] ?? "");
    expect(payload?.doc).toBe("seller_request");
    expect(payload?.rows).toEqual([]);

    cleanup();
    window.location.hash = tab.location.href.split("#")[1] ?? "";
    render(<DoorOfferPage context="lk" initialPartner={null} />);
    await waitFor(() => expect(screen.getByTestId("door-seller-request-doc")).toBeTruthy());
    const pageRoot = screen.getByTestId("door-offer-page");
    expect(pageRoot.textContent).not.toMatch(/Цена за шт|9800|9[\s\u00a0]?800/);
    expect(pageRoot.textContent).toMatch(/от\s+\d/);
    expect(pageRoot.textContent).not.toMatch(/№\s+от/);
    expect(screen.getByTestId("door-seller-request-lines").textContent).toMatch(/Короб|шт/);
  });
});