// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS } from "./variants";
import {
  ALL_PROTOTYPE_SPEC_KEYS,
  CABINET_SPEC_ORDER,
  cabinetVariantIdForSpecKey,
  prototypeSpecKeyToPlatformId,
} from "./spec";
import { resolveCabinetVariant } from "./resolve";
import type { CabinetVariantId, CabinetVariantRole } from "./types";

function partnerTypeForRole(role: CabinetVariantRole): string {
  switch (role) {
    case "specialist":
      return "MASTER";
    case "store":
      return "STORE";
    case "company":
      return "COMPANY";
  }
}

function variantIdForSpecKey(key: (typeof ALL_PROTOTYPE_SPEC_KEYS)[number]): CabinetVariantId {
  const id = cabinetVariantIdForSpecKey(key);
  if (!id) throw new Error(`missing variant for spec ${String(key)}`);
  return id;
}

describe("resolveCabinetVariant", () => {
  it.each(ALL_PROTOTYPE_SPEC_KEYS.map((key) => [key, variantIdForSpecKey(key)] as const))(
    "spec %s → variant %s",
    (specKey, expectedVariantId) => {
      const role = CABINET_VARIANTS[expectedVariantId].role;
      const platformId = prototypeSpecKeyToPlatformId(specKey);
      const resolved = resolveCabinetVariant({
        partnerType: partnerTypeForRole(role),
        specializations: [platformId],
      });
      expect(resolved?.id).toBe(expectedVariantId);
    },
  );

  it("uses the first matching specialization in profile order", () => {
    const resolved = resolveCabinetVariant({
      partnerType: "MASTER",
      specializations: ["tiles", "doors"],
    });
    expect(resolved?.id).toBe("c3");
  });

  it("returns null when specializations are empty", () => {
    expect(
      resolveCabinetVariant({ partnerType: "MASTER", specializations: [] }),
    ).toBeNull();
  });

  it("returns null for unknown specialization ids", () => {
    expect(
      resolveCabinetVariant({
        partnerType: "MASTER",
        specializations: ["unknown-spec", "not-in-taxonomy"],
      }),
    ).toBeNull();
  });

  it("returns null when partner type does not match variant role", () => {
    expect(
      resolveCabinetVariant({
        partnerType: "STORE",
        specializations: ["doors"],
      }),
    ).toBeNull();
  });

  it("covers ORDER lists for every drawn variant", () => {
    for (const [variantId, keys] of Object.entries(CABINET_SPEC_ORDER)) {
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) {
        expect(variantIdForSpecKey(key)).toBe(variantId);
      }
    }
  });
});