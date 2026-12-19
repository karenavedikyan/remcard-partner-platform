import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseRepairOfferLogoStorageUrl } from "@/lib/repair-offer-logo-storage";

describe("repairOfferLogoStorageUrl", () => {
  it("allows signed https URL on configured storage host", () => {
    const prev = process.env.REMCARD_REPAIR_OFFER_LOGO_STORAGE_HOST;
    delete process.env.REMCARD_REPAIR_OFFER_LOGO_STORAGE_HOST;
  assert.equal(
      parseRepairOfferLogoStorageUrl(
        "https://s3.twcstorage.ru/remcard-assets/repair-offer-logos/x.png?X-Amz-Signature=abc",
      )?.href,
      "https://s3.twcstorage.ru/remcard-assets/repair-offer-logos/x.png?X-Amz-Signature=abc",
    );
    if (prev) process.env.REMCARD_REPAIR_OFFER_LOGO_STORAGE_HOST = prev;
  });

  it("rejects foreign hosts and non-https", () => {
    assert.equal(
      parseRepairOfferLogoStorageUrl("https://evil.example/remcard-assets/x.png"),
      null,
    );
    assert.equal(
      parseRepairOfferLogoStorageUrl("http://s3.twcstorage.ru/remcard-assets/x.png"),
      null,
    );
  });
});