import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { AppShell } from "./AppShell";

vi.mock("@/lib/prof-admin-management-api", () => ({
  recordProfSessionVisit: vi.fn().mockResolvedValue({ ok: true, recorded: false }),
  fetchManagementOverview: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => ({ get: () => null }),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/components/account-session/AccountSessionMenu", () => ({
  AccountSessionMenu: () => <div data-testid="account-menu" />,
}));

describe("AppShell messenger chrome hooks", () => {
  it("marks topbar, sidebar and bottom nav for global messenger overrides", () => {
    render(
      <ThemeProvider>
        <CookieConsentProvider>
          <AppShell
            user={{
              id: "user-1",
              displayName: "Тестовый партнёр",
              role: "PRO",
              partnerType: "STORE",
              partnerActivities: ["STORE"],
            }}
            presentation={cabinetPresentationFixture({
              id: "user-1",
              displayName: "Тестовый партнёр",
              role: "PRO",
              partnerType: "STORE",
              partnerActivities: ["STORE"],
            })}
          >
            <div>content</div>
          </AppShell>
        </CookieConsentProvider>
      </ThemeProvider>,
    );

    expect(document.querySelector("header[data-cabinet-sticky-topbar]")).not.toBeNull();
    expect(screen.getByRole("complementary", { name: "Основная навигация" })).toHaveAttribute(
      "data-cabinet-sticky-sidebar",
    );
    expect(screen.getByRole("navigation", { name: "Мобильная навигация" })).toHaveAttribute(
      "data-cabinet-mobile-bottom",
    );
  });
});