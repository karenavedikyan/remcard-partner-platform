import { describe, expect, it } from "vitest";
import { buildPartnerShareText } from "./partner-filters";
import { matchesActivePartnerSearch } from "@/lib/partners-prototype-v1/active-list-filters";
import type { Partnership } from "@/lib/types";

function samplePartnership(overrides: Partial<Partnership> = {}): Partnership {
  return {
    id: "p1",
    status: "ACTIVE",
    initiatedBy: "me",
    note: "secret note",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    storeUserId: "me",
    proUserId: "other",
    terms: [
      {
        id: "t1",
        category: "doors",
        categoryLabel: "Двери",
        storePercent: 99,
        isExcluded: false,
        minMargin: null,
      },
    ],
    storeUser: {
      id: "me",
      displayName: "Me",
      city: "Краснодар",
      specializations: [],
      storeCategories: [],
      partnerType: null,
    },
    proUser: {
      id: "other",
      displayName: "Official Shop",
      organizationName: "Official Shop LLC",
      city: "Краснодар",
      specializations: [],
      storeCategories: [],
      partnerType: "STORE",
    },
    listPreference: { personalAlias: "My secret alias", archivedAt: null },
    ...overrides,
  };
}

describe("buildPartnerShareText", () => {
  it("excludes contract percents, notes, and personal alias", () => {
    const text = buildPartnerShareText(samplePartnership(), "me");
    expect(text).toContain("Official Shop LLC");
    expect(text).toContain("Краснодар");
    expect(text).not.toContain("99");
    expect(text).not.toContain("secret");
    expect(text).not.toContain("alias");
    expect(text).not.toContain("Двери");
  });
});

describe("matchesActivePartnerSearch linkCode", () => {
  it("matches by linkCode when present", () => {
    const row = samplePartnership({ linkCode: "ZX9K2M" });
    expect(matchesActivePartnerSearch(row, "me", "zx9k2m")).toBe(true);
    expect(matchesActivePartnerSearch(row, "me", "Ссылка")).toBe(false);
  });

  it("does not match missing or null linkCode", () => {
    expect(matchesActivePartnerSearch(samplePartnership({ linkCode: null }), "me", "zx9k2m")).toBe(
      false,
    );
    expect(matchesActivePartnerSearch(samplePartnership({}), "me", "zx9k2m")).toBe(false);
  });
});
