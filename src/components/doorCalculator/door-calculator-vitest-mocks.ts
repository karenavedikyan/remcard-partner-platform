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

export const fetchDoorQuoteMock = vi.fn();

export const fetchDoorQuotesMineMock = vi.fn(async () => ({
  items: [] as unknown[],
  canManageOrders: true,
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  probeOrganizationDoorQuotes: () => probeDoorQuotesMock(),
  postOrganizationDoorQuote: (body: unknown) => postDoorQuoteMock(body),
  fetchOrganizationDoorQuote: (id: string) => fetchDoorQuoteMock(id),
  fetchOrganizationDoorQuotesMine: () => fetchDoorQuotesMineMock(),
}));