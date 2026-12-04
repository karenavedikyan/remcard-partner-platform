import { describe, expect, it } from "vitest";
import { formatWalletRub, partnerWalletOrganization } from "./partnerWalletOrganization";
import type { PartnerRegistryItem } from "@/lib/prof-admin-partners-api";

function row(partial: Partial<PartnerRegistryItem>): PartnerRegistryItem {
  return {
    id: "u1",
    publicId: null,
    displayName: null,
    partnerType: null,
    city: null,
    registrationLabel: "ACTIVE",
    lifecycle: null,
    ...partial,
  } as PartnerRegistryItem;
}

describe("partnerWalletOrganization", () => {
  it("picks the first organization id for wallet API calls", () => {
    expect(
      partnerWalletOrganization(
        row({
          organizations: [
            { id: "org-1", name: "Alpha" },
            { id: "org-2", name: "Beta" },
          ],
        }),
      ),
    ).toEqual({ id: "org-1", name: "Alpha" });
  });

  it("returns null when organizations are missing", () => {
    expect(partnerWalletOrganization(row({ organizationName: "Solo" }))).toBeNull();
  });
});

describe("formatWalletRub", () => {
  it("formats whole rubles with locale grouping", () => {
    expect(formatWalletRub(12500)).toMatch(/12.*500.*₽/);
  });
});