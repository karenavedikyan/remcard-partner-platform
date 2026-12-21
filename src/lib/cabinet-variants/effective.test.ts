import { describe, expect, it } from "vitest";
import {
  normalizeCabinetVariantOverride,
  resolveEffectiveCabinetVariantId,
} from "./effective";

describe("resolveEffectiveCabinetVariantId", () => {
  it("uses manual override when allowed for partner type", () => {
    expect(
      resolveEffectiveCabinetVariantId({
        partnerType: "MASTER",
        specializations: [],
        override: "c2",
      }),
    ).toBe("c2");
  });

  it("ignores override from another role", () => {
    expect(
      resolveEffectiveCabinetVariantId({
        partnerType: "MASTER",
        specializations: [],
        override: "m3",
      }),
    ).toBeNull();
  });

  it("resolves automatically from specializations when override is null", () => {
    expect(
      resolveEffectiveCabinetVariantId({
        partnerType: "MASTER",
        specializations: ["doors"],
        override: null,
      }),
    ).toBe("c2");
  });
});

describe("normalizeCabinetVariantOverride", () => {
  it("drops unknown ids and cross-role ids", () => {
    expect(normalizeCabinetVariantOverride("STORE", "k2")).toBeNull();
    expect(normalizeCabinetVariantOverride("STORE", "m3")).toBe("m3");
    expect(normalizeCabinetVariantOverride("STORE", "bad")).toBeNull();
  });
});