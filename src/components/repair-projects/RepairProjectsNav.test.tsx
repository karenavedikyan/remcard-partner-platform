import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import { AppShell } from "@/components/layout/AppShell";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { AuthUser } from "@/lib/types";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => ({ get: () => null }),
}));
vi.mock("@/components/account-session/AccountSessionMenu", () => ({
  AccountSessionMenu: () => <div data-testid="account-session-menu-fixture" />,
}));

function renderShell(user: AuthUser) {
  const presentation = cabinetPresentationFixture(user, null);
  return render(
    <ThemeProvider>
      <CookieConsentProvider>
        <AppShell user={user} presentation={presentation}>
          <div>content</div>
        </AppShell>
      </CookieConsentProvider>
    </ThemeProvider>,
  );
}

describe("repair projects nav visibility", () => {
  it("shows projects for specialist master", () => {
    mockPathname = "/";
    renderShell({
      id: "m1",
      displayName: "Мастер",
      role: "PRO",
      partnerType: "MASTER",
      partnerActivities: ["SERVICE"],
    });
    const nav = screen.getByLabelText("Основная навигация");
    expect(within(nav).getByRole("link", { name: "Проекты" }).getAttribute("href")).toBe("/projects");
  });

  it("hides projects for store owner", () => {
    mockPathname = "/";
    renderShell({
      id: "s1",
      displayName: "Магазин",
      role: "PRO",
      partnerType: "STORE",
      partnerActivities: ["STORE"],
    });
    expect(screen.queryByRole("link", { name: "Проекты" })).toBeNull();
  });
});