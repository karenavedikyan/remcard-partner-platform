import { describe, expect, it } from "vitest";
import { repairOfferLogoApiPath } from "@/lib/repair-projects/offer-logo-pdf";

describe("repairOfferLogoApiPath", () => {
  it("extracts API path from remcard.ru absolute URL", () => {
    expect(
      repairOfferLogoApiPath(
        "https://remcard.ru/api/files/repair-offer-logos/abc-123?sig=1",
      ),
    ).toBe("/api/files/repair-offer-logos/abc-123");
  });

  it("returns null for unrelated URLs", () => {
    expect(repairOfferLogoApiPath("https://cdn.example/logo.png")).toBeNull();
  });
});