/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

const nav = vi.hoisted(() => ({
  params: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => nav.params,
}));

const api = vi.hoisted(() => ({
  fetchPartnerRegistry: vi.fn(),
  previewPartnerLifecycle: vi.fn(),
  previewPartnerAccountDelete: vi.fn(),
  applyPartnerAccountDelete: vi.fn(),
  applyPartnerLifecycle: vi.fn(),
}));

vi.mock("@/lib/prof-admin-partners-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/prof-admin-partners-api")>(
    "@/lib/prof-admin-partners-api",
  );
  return { ...actual, ...api };
});

import { AdminPartnersClient } from "./AdminPartnersClient";
import { AdminPartnersRegistryList } from "./AdminPartnersRegistryList";
import { VIEW_MODE_STORAGE_KEY } from "./adminPartnersRegistryConstants";
import type { PartnerRegistryItem } from "@/lib/prof-admin-partners-api";

function row(partial: Partial<PartnerRegistryItem> = {}): PartnerRegistryItem {
  return {
    id: "p1",
    publicId: "P001",
    displayName: "Тест Партнёр",
    partnerType: "AGENT",
    partnerKind: "agent",
    city: "Краснодар",
    registrationLabel: "ACTIVE",
    lifecycle: null,
    catalogVisibility: "VISIBLE",
    publicCatalogLinks: [],
    ...partial,
  };
}

describe("Admin partners registeredAt column and sort", () => {
  beforeEach(() => {
    nav.params = new URLSearchParams();
    localStorage.removeItem(VIEW_MODE_STORAGE_KEY);
    api.fetchPartnerRegistry.mockReset();
    api.fetchPartnerRegistry.mockResolvedValue({
      items: [row({ createdAt: "2024-01-15T10:00:00.000Z" })],
      total: 1,
      facets: null,
      nextCursor: null,
    });
  });

  it("shows registration date under Active/Demo in the Регистрация column", async () => {
    render(<AdminPartnersClient />);
    await waitFor(() => screen.getByText("Тест Партнёр"));
    expect(screen.getByRole("columnheader", { name: "Регистрация" })).toBeTruthy();
    expect(screen.getByText("Активный")).toBeTruthy();
    expect(screen.getByTestId("partner-registered-at").textContent).toBe("15.01.2024");
  });

  it("keeps an empty registration date cell when createdAt is absent", async () => {
    api.fetchPartnerRegistry.mockResolvedValue({
      items: [row({ createdAt: undefined })],
      total: 1,
      facets: null,
      nextCursor: null,
    });
    render(<AdminPartnersClient />);
    await waitFor(() => screen.getByText("Тест Партнёр"));
    expect(screen.getByText("Активный")).toBeTruthy();
    expect(screen.queryByTestId("partner-registered-at")).toBeNull();
  });

  it("passes sort=registered_desc|registered_asc and defaults to no sort param", async () => {
    render(<AdminPartnersClient />);
    await waitFor(() => expect(api.fetchPartnerRegistry).toHaveBeenCalled());
    const first = api.fetchPartnerRegistry.mock.calls[0]![0] as URLSearchParams;
    expect(first.get("sort")).toBeNull();

    fireEvent.change(screen.getByTestId("partner-registry-sort"), {
      target: { value: "registered_desc" },
    });
    await waitFor(() => {
      const last = api.fetchPartnerRegistry.mock.calls.at(-1)![0] as URLSearchParams;
      expect(last.get("sort")).toBe("registered_desc");
    });

    fireEvent.change(screen.getByTestId("partner-registry-sort"), {
      target: { value: "registered_asc" },
    });
    await waitFor(() => {
      const last = api.fetchPartnerRegistry.mock.calls.at(-1)![0] as URLSearchParams;
      expect(last.get("sort")).toBe("registered_asc");
    });
  });

  it("shows registration date in the mobile/card row without requiring horizontal scroll markup", () => {
    const headerRef = { current: null } as React.RefObject<HTMLInputElement>;
    const cardsRef = { current: null } as React.RefObject<HTMLInputElement>;
    render(
      <AdminPartnersRegistryList
        viewMode="cards"
        items={[row({ createdAt: "2024-06-01T12:00:00.000Z" })]}
        loading={false}
        selectedIds={new Map()}
        pageSelectState="none"
        onTogglePageSelect={() => {}}
        onToggleRow={() => {}}
        selectionBlocked={false}
        singleSelected={null}
        onOpenPartner={() => {}}
        interactionsDisabled={false}
        headerSelectRef={headerRef}
        cardsPageSelectRef={cardsRef}
      />,
    );
    expect(screen.getByTestId("partner-registered-at").textContent).toBe("01.06.2024");
    expect(screen.getByText("Активный")).toBeTruthy();
  });

  it("shows Дата регистрации with time in the partner detail card", async () => {
    render(<AdminPartnersClient />);
    await waitFor(() => screen.getByText("Тест Партнёр"));
    fireEvent.click(screen.getByRole("button", { name: /Открыть карточку Тест Партнёр/ }));
    await waitFor(() => screen.getByRole("heading", { name: "Карточка партнёра" }));
    const dialog = screen.getByRole("heading", { name: "Карточка партнёра" }).closest("dialog");
    expect(dialog).toBeTruthy();
    expect(within(dialog as HTMLElement).getByText("Дата регистрации")).toBeTruthy();
    const value = within(dialog as HTMLElement).getByTestId("partner-detail-registered-at");
    expect(value.textContent).toMatch(/15\.01\.2024/);
    expect(value.textContent).toMatch(/13:00/);
  });
});
