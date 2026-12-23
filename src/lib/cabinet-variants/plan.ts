import type { CabinetVariantId } from "./types";

/**
 * Prototype `partner/cab-variants.js` — `PLAN` (cabMatrix): who enters each store/company cabinet variant.
 * Drawn variants on the platform: m3 (store), k2 and k3 (company).
 */
const PLAN_M3_GOODS = [
  "doors",
  "windows",
  "gates",
  "furniture",
  "kitchen",
  "curtains",
  "fireplaces",
  "bath_sauna",
  "pools",
] as const;

/** Prototype PLAN `who` labels → platform direction ids (partner-taxonomy services / products). */
const PLAN_K2_WHO_SPECS = [
  "doors",
  "windows",
  "ceilings",
  "climate",
  "engineering",
] as const;

const PLAN_K3_WHO_SPECS = [
  "kitchen",
  "furniture",
  "windows",
  "doors",
  "r-37",
  "r-65",
] as const;

export const CABINET_PLAN_AMBIGUOUS_COMPANY_SPECS: readonly string[] = ["doors", "windows"];

const COMPANY_SPEC_TO_VARIANTS = new Map<string, Set<CabinetVariantId>>();
for (const id of PLAN_K2_WHO_SPECS) {
  let set = COMPANY_SPEC_TO_VARIANTS.get(id);
  if (!set) {
    set = new Set();
    COMPANY_SPEC_TO_VARIANTS.set(id, set);
  }
  set.add("k2");
}
for (const id of PLAN_K3_WHO_SPECS) {
  let set = COMPANY_SPEC_TO_VARIANTS.get(id);
  if (!set) {
    set = new Set();
    COMPANY_SPEC_TO_VARIANTS.set(id, set);
  }
  set.add("k3");
}

const M3_GOODS_SET = new Set<string>(PLAN_M3_GOODS);

export function storeM3GoodsIds(): readonly string[] {
  return PLAN_M3_GOODS;
}

export function companyPlanVariantForSpecialization(
  specializationId: string,
): CabinetVariantId | "ambiguous" | null {
  const trimmed = specializationId.trim();
  if (!trimmed) return null;
  if (trimmed === "k2") return "k2";
  if (trimmed === "k3") return "k3";
  const variants = COMPANY_SPEC_TO_VARIANTS.get(trimmed);
  if (!variants || variants.size === 0) return null;
  if (variants.size > 1) return "ambiguous";
  return [...variants][0] ?? null;
}

export function storePlanVariantForSpecialization(specializationId: string): CabinetVariantId | null {
  const trimmed = specializationId.trim();
  if (!trimmed) return null;
  if (trimmed === "m3") return "m3";
  return M3_GOODS_SET.has(trimmed) ? "m3" : null;
}

/** All platform specialization ids that appear in PLAN for table tests. */
export function allPlanStoreSpecializationIds(): string[] {
  return [...PLAN_M3_GOODS];
}

export function allPlanCompanySpecializationIds(): string[] {
  const ids = new Set<string>([...PLAN_K2_WHO_SPECS, ...PLAN_K3_WHO_SPECS]);
  return [...ids].sort();
}