/**
 * Шаг 1 общего кабинета: порядок меню, нижняя панель и главная (store/company);
 * кабинет специалиста (master) не затрагивается.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import type { AuthUser } from "@/lib/types";
import { AppShell } from "@/components/layout/AppShell";
import {
  cabinetPresentationFixture,
  companyOrgEmployeeContext,
  storeOrgEmployeeContext,
} from "@/lib/cabinet-presentation/test-fixtures";
import {
  businessNavMoreItems,
  COMPANY_DESKTOP_NAV,
  COMPANY_MOBILE_BOTTOM,
  STORE_DESKTOP_NAV,
  STORE_MOBILE_BOTTOM,
} from "@/lib/business-nav/sections";
import { filterBusinessDesktopNav } from "@/lib/door-calculator/access";
import { filterNavForRepairProjects } from "@/lib/repair-projects/access";
import { MASTER_DESKTOP_NAV, MASTER_MOBILE_BOTTOM } from "@/lib/master-nav/sections";
import { buildLeadHomeSections } from "@/lib/business-home/lead-home-model";

let mockPathname = "/";
let mockSearch = "";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => ({
    get(name: string) {
      return new URLSearchParams(mockSearch).get(name);
    },
  }),
}));

vi.mock("@/components/account-session/AccountSessionMenu", () => ({
  AccountSessionMenu: () => <div data-testid="account-session-menu-fixture" />,
}));

function renderNav(
  user: AuthUser,
  proContext: Parameters<typeof cabinetPresentationFixture>[1] = null,
) {
  const presentation = cabinetPresentationFixture(user, proContext);
  return { presentation, view: render(
    <ThemeProvider>
      <CookieConsentProvider>
        <AppShell user={user} presentation={presentation}>
          <div>content</div>
        </AppShell>
      </CookieConsentProvider>
    </ThemeProvider>,
  ) };
}

function sidebarLabels() {
  const nav = screen.getByLabelText("Основная навигация");
  return within(nav)
    .getAllByRole("link")
    .map((el) => el.textContent?.replace(/\d+$/, "").trim());
}

function bottomLabels() {
  const bottom = screen.getByLabelText("Мобильная навигация");
  return within(bottom)
    .getAllByRole("link")
    .map((el) => el.textContent?.trim());
}

describe("common cabinet step 1 — nav contract", () => {
  it("store owner/employee sidebar and mobile match lead-desk main + more (catalog hidden without 1C)", () => {
    mockPathname = "/";
    const { presentation } = renderNav(
      {
        id: "u1",
        displayName: "Магазин",
        role: "PRO",
        partnerType: "STORE",
        partnerActivities: ["STORE"],
      },
      storeOrgEmployeeContext,
    );
    const desktop = filterNavForRepairProjects(
      filterBusinessDesktopNav(STORE_DESKTOP_NAV, presentation),
      presentation,
    );
    expect(sidebarLabels()).toEqual(desktop.map((i) => i.label));
    const mobile = filterNavForRepairProjects(
      filterBusinessDesktopNav(STORE_MOBILE_BOTTOM, presentation),
      presentation,
    );
    expect(bottomLabels()).toEqual(mobile.map((i) => i.label));
    expect(screen.getByTestId("cabinet-mobile-nav-more")).toBeTruthy();
    expect(businessNavMoreItems(desktop, mobile).map((i) => i.label)).toEqual(
      desktop.filter((i) => !mobile.some((m) => m.href === i.href)).map((i) => i.label),
    );
  });

  it("company owner sidebar and mobile: projects in main four on phone", () => {
    mockPathname = "/";
    const { presentation } = renderNav({
      id: "co1",
      displayName: "Компания",
      role: "PRO",
      partnerType: "COMPANY",
      partnerActivities: ["STORE"],
    });
    const desktop = filterNavForRepairProjects(
      filterBusinessDesktopNav(COMPANY_DESKTOP_NAV, presentation),
      presentation,
    );
    expect(sidebarLabels()).toEqual(desktop.map((i) => i.label));
    expect(sidebarLabels()[1]).toBe("Проекты");
    const mobile = filterNavForRepairProjects(
      filterBusinessDesktopNav(COMPANY_MOBILE_BOTTOM, presentation),
      presentation,
    );
    expect(bottomLabels()).toEqual(mobile.map((i) => i.label));
    expect(within(screen.getByLabelText("Мобильная навигация")).queryByRole("link", { name: "Профиль" })).toBeNull();
  });

  it("master specialist nav order is unchanged", () => {
    mockPathname = "/";
    renderNav({
      id: "m1",
      displayName: "Специалист",
      role: "PRO",
      partnerType: "MASTER",
      partnerActivities: ["SERVICE"],
    });
    expect(sidebarLabels()).toEqual(MASTER_DESKTOP_NAV.map((i) => i.label));
    expect(bottomLabels()).toEqual(MASTER_MOBILE_BOTTOM.map((i) => i.label));
  });

  it("lead home model has no order/request chips on tiles", () => {
    const { tiles } = buildLeadHomeSections({
      partnerType: "STORE",
      visibleNav: STORE_DESKTOP_NAV,
      metricsPrimary: { state: "ok", value: 1 },
      tileMetrics: {
        activeProjects: null,
        catalogPositions: 5,
        appeals: [],
        appealsListComplete: true,
        materialRequestsNewCount: null,
        siteClientLeadsNewCount: null,
      },
    });
    for (const tile of tiles) {
      expect((tile as { chips?: unknown }).chips).toBeUndefined();
    }
  });
});