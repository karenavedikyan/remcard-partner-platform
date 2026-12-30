/**
 * Импортировать до DoorCalculatorWizard в тестах калькулятора (lk вызывает useRouter).
 */
import { vi } from "vitest";

if (typeof window !== "undefined") {
  window.scrollTo = vi.fn((arg?: number | ScrollToOptions, y?: number) => {
    const top =
      typeof arg === "object" && arg != null && "top" in arg
        ? Number(arg.top) || 0
        : typeof arg === "number"
          ? y ?? arg
          : 0;
    document.documentElement.scrollTop = top;
    document.body.scrollTop = top;
  }) as typeof window.scrollTo;
}

export const routerPushMock = vi.fn();

export const routerReplaceMock = vi.fn();

/** Query string without leading `?` for useSearchParams in calculator tests. */
export const doorCalcNavigationSearch = { value: "" };

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock, replace: routerReplaceMock, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(doorCalcNavigationSearch.value),
  usePathname: () => "/doors-calculator",
}));

export const probeDoorQuotesMock = vi.fn(async () => "forbidden" as const);

export const postDoorQuoteMock = vi.fn();

export const fetchDoorQuoteMock = vi.fn(async (id: string) => ({
  item: {
    id,
    client: "Анна",
    title: "Двери и проёмы",
    meta: "1 проём",
    total: 10000,
    status: "quote" as const,
    orderNo: null,
    createdAt: "2026-12-26T10:00:00.000Z",
    updatedAt: "2026-12-26T10:00:00.000Z",
    state: {},
  },
}));

export const fetchDoorQuotesMineMock = vi.fn(async () => ({
  items: [] as unknown[],
  canManageOrders: true,
}));

export const fetchDoorQuotesMock = vi.fn(async () => ({
  items: [] as unknown[],
  canManageOrders: true,
}));

export const postDoorOfferLinkMock = vi.fn(async (_quoteId: string, _body: unknown) => ({
  token: "tok-door-offer-test",
  item: {
    id: "dq-offer-link",
    client: "Клиент",
    title: "Двери и проёмы",
    meta: "1 проём",
    total: 10000,
    status: "client" as const,
    orderNo: null,
    createdAt: "2026-12-26T10:00:00.000Z",
    updatedAt: "2026-12-26T10:00:00.000Z",
  },
}));

vi.mock("@/lib/organization-door-offers/api", () => ({
  postOrganizationDoorQuoteOfferLink: (quoteId: string, body: unknown) =>
    postDoorOfferLinkMock(quoteId, body),
  fetchPublicDoorOffer: vi.fn(),
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeDoorQuotesMock(),
  postOrganizationDoorQuote: (body: unknown) => postDoorQuoteMock(body),
  fetchOrganizationDoorQuote: (id: string) => fetchDoorQuoteMock(id),
  fetchOrganizationDoorQuotesMine: () => fetchDoorQuotesMineMock(),
  fetchOrganizationDoorQuotes: () => fetchDoorQuotesMock(),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));