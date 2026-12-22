// @vitest-environment node
import { describe, expect, it } from "vitest";
import contractJson from "@/test-data/repair-path/partner-taxonomy-contract.json";
import { STORE_CATEGORY_CHIP_KEYS } from "@/lib/store-categories";
import {
  CABINET_PLAN_AMBIGUOUS_COMPANY_SPECS,
  storeM3GoodsIds,
} from "./plan";
import { CABINET_VARIANTS } from "./variants";
import {
  ALL_PROTOTYPE_SPEC_KEYS,
  CABINET_SPEC_ORDER,
  cabinetVariantIdForSpecKey,
  prototypeSpecKeyToPlatformId,
} from "./spec";
import { resolveCabinetVariant } from "./resolve";
import type { CabinetVariantId, CabinetVariantRole } from "./types";

/** Prototype PLAN m1/m2 `goods` (general store cabinet, not m3). */
const PLAN_M1_GOODS = [
  "construction",
  "tools",
  "plumbing",
  "electrical",
  "heating",
  "climate",
  "smart_home",
  "paint",
  "decor",
  "handles",
  "textile",
  "garden",
] as const;
const PLAN_M2_GOODS = ["tiles", "flooring", "wallpaper", "ceilings", "lighting"] as const;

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

  it("resolves m3 for store when specialization is in PLAN m3 goods", () => {
    expect(
      resolveCabinetVariant({
        partnerType: "STORE",
        specializations: ["doors"],
      })?.id,
    ).toBe("m3");
  });

  it("resolves k2/k3 for company from PLAN who (specialization order wins)", () => {
    expect(
      resolveCabinetVariant({
        partnerType: "COMPANY",
        specializations: ["ceilings"],
      })?.id,
    ).toBe("k2");
    expect(
      resolveCabinetVariant({
        partnerType: "COMPANY",
        specializations: ["kitchen"],
      })?.id,
    ).toBe("k3");
    expect(
      resolveCabinetVariant({
        partnerType: "COMPANY",
        specializations: ["kitchen", "doors"],
      })?.id,
    ).toBe("k3");
  });

  it("returns null for ambiguous company PLAN keys without an unambiguous specialization first", () => {
    expect(
      resolveCabinetVariant({
        partnerType: "COMPANY",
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

describe("PLAN partner type + specialization → variant table", () => {
  type Row = { partnerType: string; specialization: string; variant: CabinetVariantId | null };

  function expectedStoreVariant(productId: string): CabinetVariantId | null {
    return storeM3GoodsIds().includes(productId as (typeof storeM3GoodsIds)[number])
      ? "m3"
      : null;
  }

  function expectedCompanyVariant(serviceId: string): CabinetVariantId | null {
    const resolved = resolveCabinetVariant({
      partnerType: "COMPANY",
      specializations: [serviceId],
    });
    return resolved?.id ?? null;
  }

  it("matches prototype PLAN for store and company (snapshot table)", () => {
    const rows: Row[] = [];

    for (const id of [...PLAN_M1_GOODS, ...PLAN_M2_GOODS, ...storeM3GoodsIds()]) {
      rows.push({
        partnerType: "STORE",
        specialization: id,
        variant: expectedStoreVariant(id),
      });
    }
    for (const id of STORE_CATEGORY_CHIP_KEYS) {
      if (rows.some((r) => r.partnerType === "STORE" && r.specialization === id)) continue;
      rows.push({
        partnerType: "STORE",
        specialization: id,
        variant: expectedStoreVariant(id),
      });
    }

    const serviceIds = contractJson.services.map((s) => s.id);
    for (const id of serviceIds) {
      rows.push({
        partnerType: "COMPANY",
        specialization: id,
        variant: expectedCompanyVariant(id),
      });
    }

    expect(CABINET_PLAN_AMBIGUOUS_COMPANY_SPECS).toEqual(["doors", "windows"]);
    expect(rows.filter((r) => r.partnerType === "STORE" && r.variant === "m3").length).toBe(
      storeM3GoodsIds().length,
    );
    expect(
      rows.filter(
        (r) => r.partnerType === "STORE" && r.specialization === "tiles" && r.variant === null,
      ),
    ).toHaveLength(1);

    expect(rows).toMatchSnapshot();
  });
});