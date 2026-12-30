/**
 * @vitest-environment jsdom
 * QR-2: QR и ссылка в документе «Заявка продавцу».
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { queryDoorCalcStep4Ready, waitForDoorCalcStep4 } from './door-calculator-test-helpers';
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newOpening } from "@/lib/doorCalculator/calc";
import type { DoorAccessoryCatalogItem, DoorCatalogModel } from "@/lib/doorCalculator";
import { buildOfferPayload, decodeOfferPayload, encodeOfferPayload } from "@/lib/doorCalculator/offer";
import { buildDoorSellerRequestOfferPayload } from "@/lib/doorCalculator/door-seller-request-offer";
import type { DoorPurchaseLine } from "@/lib/doorCalculator/door-purchase";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { DEFERRED_DOCUMENT_TAB_BLOCKED_MESSAGE } from "@/lib/open-deferred-document-tab";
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
];

const prices = {
  blade: 9800,
  box: 1200,
  nal: 580,
  d100: 890,
};

const QUOTE_ID = "dq-qr2";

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
    accessoryPicks: { box: "Короб тест" },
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

function installDoorApiFetch(opts?: { draftToken?: string | null }) {
  const purchasePosts: PurchasePostBody[] = [];
  const draftToken = opts?.draftToken === undefined ? "tok-draft-1" : opts.draftToken;
  const origFetch = global.fetch.bind(global);
  vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.includes("/api/remcard")) {
      return origFetch(input, init);
    }
    const path = url.replace(/^.*\/api\/remcard/, "");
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
    if (path === "/api/pro/organization/door-purchases" && init?.method === "POST") {
      const body = JSON.parse(String(init.body ?? "{}")) as PurchasePostBody;
      purchasePosts.push(body);
      const token = body.send ? `tok-sent-${purchasePosts.length}` : draftToken;
      return new Response(
        JSON.stringify({
          item: {
            id: "dp-1",
            quoteId: QUOTE_ID,
            token,
            status: body.send ? "sent" : "draft",
            seller: body.seller ?? "",
            title: "Двери и проёмы",
            lines: [],
            total: 0,
            date: "2026-01-01",
            orderNo: null,
            client: "Клиент Тест",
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
  return { purchasePosts };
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

function sellerRequestLines(): DoorPurchaseLine[] {
  return [{ k: "box", name: "Короб тест", qty: 3, unit: "шт", est: 780 }];
}

function renderSellerDoc(link: string | undefined, partnerVisible = true) {
  const payload = buildDoorSellerRequestOfferPayload({
    openings: baseSession().openings,
    model,
    prices,
    discount: "",
    shareDobor: true,
    obj: baseSession().obj,
    accessoryPicks: baseSession().accessoryPicks,
    doorsAndInstallGoods: false,
    installOnly: false,
    rateItems: [],
    servicesInput: null,
    seller: "Оптовик",
    hideMe: false,
    quoteId: QUOTE_ID,
    showCustomerInDoc: true,
    showPartnerInDoc: partnerVisible,
    purchaseLines: sellerRequestLines(),
    ...(link ? { link } : {}),
  });
  window.location.hash = encodeOfferPayload(payload);
  const host = document.createElement("div");
  document.body.appendChild(host);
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
    { container: host },
  );
  return host;
}

describe("door seller request QR (QR-2)", () => {
  let purchasePosts: PurchasePostBody[] = [];

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
    ({ purchasePosts } = installDoorApiFetch());
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("сохраняет черновик, открывает документ со ссылкой и показывает QR", async () => {
    const { user, dialog } = await mountBuyView();
    const tab = mockDocumentTab();
    vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);

    await user.click(within(dialog).getByTestId("door-purchase-open-draft"));
    await waitFor(() => expect(purchasePosts.some((p) => p.send === false)).toBe(true));
    expect(purchasePosts.find((p) => p.send === false)?.send).toBe(false);
    await waitFor(() => expect(tab.location.href).toMatch(/\/doors-calculator\/offer#/));

    const payload = decodeOfferPayload(tab.location.href.split("#")[1] ?? "");
    const publicLink = doorPurchasePublicUrl("tok-draft-1");
    expect(payload?.link).toBe(publicLink);
    expect(payload?.link).toMatch(/zakupka\/tok-draft-1/);

    const hostWithLink = renderSellerDoc(publicLink, true);
    await waitFor(() => expect(within(hostWithLink).getByTestId("doc-qr")).toBeTruthy());
    const qrWithPartner = within(hostWithLink).getByTestId("doc-qr");
    expect(qrWithPartner.querySelector("svg")).toBeTruthy();
    expect(hostWithLink.textContent).toMatch(/Заявка онлайн/);
    expect(hostWithLink.textContent).toMatch(/наведите камеру телефона/);
    expect(hostWithLink.textContent).not.toContain(publicLink);
    expect(within(hostWithLink).getByTestId("door-offer-contact-block")).toBeTruthy();

    cleanup();
    const hostHiddenPartner = renderSellerDoc(publicLink, false);
    await waitFor(() => expect(within(hostHiddenPartner).getByTestId("doc-qr")).toBeTruthy());
    expect(within(hostHiddenPartner).queryByTestId("door-offer-contact-block")).toBeNull();
    expect(within(hostHiddenPartner).getByTestId("doc-qr").querySelector("svg")).toBeTruthy();

    cleanup();
    const hostNoLink = renderSellerDoc(undefined, true);
    await waitFor(() => expect(within(hostNoLink).getByTestId("door-seller-request-doc")).toBeTruthy());
    expect(within(hostNoLink).queryByTestId("doc-qr")).toBeNull();

    cleanup();
    const cpPayload = buildOfferPayload(
      baseSession().openings,
      model,
      prices,
      0,
      true,
      baseSession().obj,
      baseSession().accessoryPicks,
      false,
      false,
      [],
      null,
    );
    window.location.hash = encodeOfferPayload({ ...cpPayload, link: publicLink });
    render(<DoorOfferPage context="lk" initialPartner={null} />);
    await waitFor(() => expect(screen.getByRole("heading", { name: "Коммерческое предложение" })).toBeTruthy());
    expect(screen.queryByTestId("doc-qr")).toBeNull();

    cleanup();
    vi.restoreAllMocks();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://prof.remcard.ru");
    purchasePosts = installDoorApiFetch({ draftToken: null }).purchasePosts;
    const { user: user2, dialog: dialog2 } = await mountBuyView();
    const tabErr = mockDocumentTab();
    vi.spyOn(window, "open").mockReturnValue(tabErr as unknown as Window);
    await user2.click(within(dialog2).getByTestId("door-purchase-open-draft"));
    await waitFor(() =>
      expect(within(dialog2).getByTestId("door-purchase-seller-error").textContent).toMatch(
        /Сервер не вернул ссылку на заявку/,
      ),
    );
    expect(tabErr.close).toHaveBeenCalled();
  });
});