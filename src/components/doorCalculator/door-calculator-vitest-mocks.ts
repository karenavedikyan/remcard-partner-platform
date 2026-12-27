/**
 * Импортировать до DoorCalculatorWizard в тестах калькулятора (lk вызывает useRouter).
 */
import { vi } from "vitest";

export const routerPushMock = vi.fn();

export const routerReplaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock, replace: routerReplaceMock, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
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

export const postDoorPurchaseMock = vi.fn();

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeDoorQuotesMock(),
  postOrganizationDoorQuote: (body: unknown) => postDoorQuoteMock(body),
  fetchOrganizationDoorQuote: (id: string) => fetchDoorQuoteMock(id),
  fetchOrganizationDoorQuotesMine: () => fetchDoorQuotesMineMock(),
}));

vi.mock("@/lib/organization-door-purchases/api", () => ({
  postOrganizationDoorPurchase: (body: unknown) => postDoorPurchaseMock(body),
}));