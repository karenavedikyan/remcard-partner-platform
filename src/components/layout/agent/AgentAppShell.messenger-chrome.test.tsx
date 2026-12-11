import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import type { CabinetUiPreferencesResponse } from "@/lib/cabinet-ui-preferences-types";
import { defaultAgentMobileNavKeys } from "@/lib/agent-nav/sections";
import type { AuthUser } from "@/lib/types";
import { AgentAppShell } from "./AgentAppShell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

vi.mock("@/components/account-session/AccountSessionMenu", () => ({
  AccountSessionMenu: () => <div data-testid="account-menu" />,
}));

vi.mock("@/components/layout/agent/useAgentCabinetUiPrefs", () => ({
  useAgentCabinetUiPrefs: (initial: CabinetUiPreferencesResponse) => ({
    prefs: initial,
    saveMobileNavKeys: vi.fn(),
    saveTheme: vi.fn(),
  }),
}));

vi.mock("@/components/layout/agent/useAgentThemeSync", () => ({
  useAgentThemeSync: () => undefined,
}));

const user: AuthUser = {
  id: "u1",
  displayName: "Тест",
  role: "PRO",
  partnerType: "MASTER",
};

const FULL_PERMITTED = ["home", "partners", "wallet", "profile"] as const;

const prefs: CabinetUiPreferencesResponse = {
  contractVersion: "2026-10-14.r01",
  pilotEnabled: true,
  pilotActive: true,
  contextKey: "test",
  version: 1,
  theme: "light",
  mobileNavKeys: defaultAgentMobileNavKeys(FULL_PERMITTED),
  permittedKeys: [...FULL_PERMITTED],
  defaultMobileNavKeys: defaultAgentMobileNavKeys(FULL_PERMITTED),
};

describe("AgentAppShell messenger chrome hooks", () => {
  it("marks topbar, sidebar and bottom nav for global messenger overrides", () => {
    render(
      <ThemeProvider>
        <AgentAppShell user={user} initialPrefs={prefs}>
          <p>Страница</p>
        </AgentAppShell>
      </ThemeProvider>,
    );

    expect(screen.getByTestId("agent-product-topbar")).toHaveAttribute("data-cabinet-sticky-topbar");
    expect(screen.getByRole("complementary", { name: "Основная навигация" })).toHaveAttribute(
      "data-cabinet-sticky-sidebar",
    );
    expect(screen.getByRole("navigation", { name: "Мобильная навигация" })).toHaveAttribute(
      "data-cabinet-mobile-bottom",
    );
  });
});