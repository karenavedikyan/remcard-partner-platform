// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import {
  isPartnerOrderVariantId,
  PARTNER_ORDER_VARIANT_IDS,
  type PartnerOrderVariantId,
} from "@/lib/partner-orders/types";

describe("PartnerOrderVariantId", () => {
  it("включает c2–c5 и m3, k2, k3", () => {
    expect([...PARTNER_ORDER_VARIANT_IDS]).toEqual([
      "c2",
      "c3",
      "c4",
      "c5",
      "m3",
      "k2",
      "k3",
    ]);
    for (const id of PARTNER_ORDER_VARIANT_IDS) {
      expect(isPartnerOrderVariantId(id)).toBe(true);
      expect(CABINET_VARIANTS[id as PartnerOrderVariantId].path.length).toBeGreaterThan(0);
    }
    expect(isPartnerOrderVariantId("c1")).toBe(false);
  });
});