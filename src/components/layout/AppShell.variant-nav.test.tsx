import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import type { AuthUser } from "@/lib/types";
import { AppShell } from "./AppShell";
import { CABINET_VARIANTS, DRAWN_CABINET_VARIANT_IDS } from "@/lib/cabinet-variants";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { CabinetPresentationSnapshot } from "@/lib/cabinet-presentation/types";

let mockPathname = "/";
let mockSearch = "";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => ({
    get(name: string) {
      const params = new URLSearchParams(mockSearch);
      return params.get(name);
    },
  }),
}));

vi.mock("@/components/account-session/AccountSessionMenu", () => ({
  AccountSessionMenu: () => <div data-testid="account-session-menu-fixture" />,
}));

function userForVariant(id: (typeof DRAWN_CABINET_VARIANT_IDS)[number]): AuthUser {
  const variant = CABINET_VARIANTS[id];
  if (variant.role === "specialist") {
    return {
      id: `u-${id}`,
      displayName: "Специалист",
      role: "PRO",
      partnerType: "MASTER",
      partnerActivities: ["SERVICE"],
    };
  }
  if (variant.role === "store") {
    return {
      id: `u-${id}`,
      displayName: "Магазин",
      role: "PRO",
      partnerType: "STORE",
      partnerActivities: ["STORE"],
    };
  }
  return {
    id: `u-${id}`,
    displayName: "Компания",
    role: "PRO",
    partnerType: "COMPANY",
    partnerActivities: ["STORE"],
  };
}

function navModeForVariant(id: (typeof DRAWN_CABINET_VARIANT_IDS)[number]) {
  const role = CABINET_VARIANTS[id].role;
  if (role === "specialist") return "master" as const;
  if (role === "store") return "business-store" as const;
  return "business-company" as const;
}

function renderVariantShell(id: (typeof DRAWN_CABINET_VARIANT_IDS)[number]) {
  const user = userForVariant(id);
  const base = cabinetPresentationFixture(user);
  const presentation: CabinetPresentationSnapshot = {
    ...base,
    navMode: navModeForVariant(id),
    cabinetVariant: CABINET_VARIANTS[id],
  };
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

describe("AppShell cabinet variant nav", () => {
  it.each(DRAWN_CABINET_VARIANT_IDS)("%s bottom nav keys match CABINET_VARIANTS.nav", (id) => {
    mockPathname = "/";
    mockSearch = "";
    renderVariantShell(id);
    const variant = CABINET_VARIANTS[id];
    const bottom = screen.getByLabelText("Мобильная навигация");
    for (const key of variant.nav) {
      expect(within(bottom).getByTestId(`nav-mobile-${key}`)).toBeTruthy();
    }
    expect(screen.getByTestId("cabinet-mobile-nav-more")).toBeTruthy();
  });

  it("c3 highlights calc in bottom bar data model", () => {
    renderVariantShell("c3");
    expect(screen.getByTestId("nav-mobile-calc")).toBeTruthy();
    expect(CABINET_VARIANTS.c3.mainNav).toBe("calc");
  });
});