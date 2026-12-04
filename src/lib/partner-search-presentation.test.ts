import { describe, expect, it } from "vitest";
import type { PartnerSearchResult } from "@/lib/types";
import {
  formatPartnerRegisteredMonthYear,
  partnerPlural,
  searchResultShortBio,
  searchResultTrustLineSegments,
} from "./partner-search-presentation";

const base = (overrides: Partial<PartnerSearchResult> = {}): PartnerSearchResult => ({
  id: "p1",
  displayName: "Demo",
  city: "Краснодар",
  photoUrl: null,
  description: null,
  specializations: [],
  badges: [],
  storeCategories: [],
  branches: [],
  rating: null,
  ratingCount: 0,
  partnershipStatus: null,
  ...overrides,
});

describe("partner-search-presentation", () => {
  it("formats registered month/year in genitive", () => {
    expect(formatPartnerRegisteredMonthYear("2026-03-15T12:00:00.000Z")).toBe("марта 2026");
  });

  it("picks tagline, then truncated first sentence, else null", () => {
    expect(searchResultShortBio(base({ tagline: "Со склада" }))).toBe("Со склада");
    expect(
      searchResultShortBio(
        base({
          description:
            "Первое предложение о компании. Второе не должно попасть в карточку целиком.",
        }),
      ),
    ).toBe("Первое предложение о компании.");
    expect(searchResultShortBio(base())).toBeNull();
  });

  it("builds trust segments for reviews, agent, and missing registeredAt", () => {
    expect(
      searchResultTrustLineSegments(
        base({ rating: 4.8, ratingCount: 23, registeredAt: "2026-01-10T00:00:00.000Z" }),
      ).map((s) => s.kind),
    ).toContain("rating");
    expect(
      searchResultTrustLineSegments(
        base({ canReceiveCertificates: false, registeredAt: "2026-04-01T00:00:00.000Z" }),
      )[0],
    ).toEqual({ kind: "agent-since", since: "апреля 2026" });
    expect(searchResultTrustLineSegments(base({ ratingCount: 0 }))[0]).toEqual({
      kind: "no-reviews",
      since: null,
    });
  });

  it("pluralizes Russian review and partner labels", () => {
    expect(partnerPlural(1, "отзыв", "отзыва", "отзывов")).toBe("отзыв");
    expect(partnerPlural(2, "отзыв", "отзыва", "отзывов")).toBe("отзыва");
    expect(partnerPlural(5, "партнёр", "партнёра", "партнёров")).toBe("партнёров");
  });
});