import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import type { AuthUser } from "@/lib/types";
import { AppShell } from "./AppShell";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { fixtureOptovikOwnerProContext } from "@/lib/employee-workspace-data/fixtures";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => ({
    get: () => null,
  }),
}));

vi.mock("@/components/account-session/AccountSessionMenu", () => ({
  AccountSessionMenu: () => <div data-testid="account-session-menu-fixture" />,
}));

function ownerPresentation() {
  const user: AuthUser = {
    id: "owner-1",
    displayName: "ОПТОВИК",
    role: "PRO",
    partnerType: "COMPANY",
    partnerActivities: ["STORE"],
  };
  return {
    user,
    presentation: {
      ...cabinetPresentationFixture(user, fixtureOptovikOwnerProContext()),
      partner1cCatalogNavVisible: true,
    },
  };
}

describe("AppShell catalog nav (server flag)", () => {
  it("shows Каталог when partner1cCatalogNavVisible is true without client env", () => {
    delete process.env.PARTNER_1C_CATALOG_ENABLED;
    mockPathname = "/";
    const { user, presentation } = ownerPresentation();
    render(
      <ThemeProvider>
        <CookieConsentProvider>
          <AppShell user={user} presentation={presentation}>
            <div>content</div>
          </AppShell>
        </CookieConsentProvider>
      </ThemeProvider>,
    );
    const nav = screen.getByLabelText("Основная навигация");
    expect(within(nav).getByRole("link", { name: "Каталог" })).toHaveAttribute("href", "/catalog");
    expect(screen.getByTestId("cabinet-mobile-nav-more")).toBeTruthy();
  });

  it("marks Каталог active on /catalog", () => {
    delete process.env.PARTNER_1C_CATALOG_ENABLED;
    mockPathname = "/catalog";
    const { user, presentation } = ownerPresentation();
    render(
      <ThemeProvider>
        <CookieConsentProvider>
          <AppShell user={user} presentation={presentation}>
            <div>content</div>
          </AppShell>
        </CookieConsentProvider>
      </ThemeProvider>,
    );
    const nav = screen.getByLabelText("Основная навигация");
    expect(within(nav).getByRole("link", { name: "Каталог" })).toHaveAttribute("aria-current", "page");
  });
});