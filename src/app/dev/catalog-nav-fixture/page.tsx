"use client";

import { AppShell } from "@/components/layout/AppShell";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import { fixtureOptovikOwnerProContext } from "@/lib/employee-workspace-data/fixtures";
import type { AuthUser } from "@/lib/types";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";

const user: AuthUser = {
  id: "capture-owner",
  displayName: "ОПТОВИК",
  role: "PRO",
  partnerType: "COMPANY",
  partnerActivities: ["STORE"],
};

export default function CatalogNavFixturePage() {
  if (process.env.NODE_ENV === "production") return null;
  const presentation = {
    ...cabinetPresentationFixture(user, fixtureOptovikOwnerProContext()),
    partner1cCatalogNavVisible: true,
  };
  return (
    <ThemeProvider>
      <CookieConsentProvider>
        <AppShell user={user} presentation={presentation}>
          <p className="muted">Fixture: видимость пункта «Каталог» при серверном флаге</p>
        </AppShell>
      </CookieConsentProvider>
    </ThemeProvider>
  );
}