// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  COMPANY_DESKTOP_NAV,
  STORE_DESKTOP_NAV,
} from "@/lib/business-nav/sections";
import { CABINET_VARIANTS, DRAWN_CABINET_VARIANT_IDS } from "./variants";
import { cabinetVariantNavModel, type CabinetVariantNavModel } from "./nav";
import { cabinetVariantMainActionHref } from "./nav-keys";
import type { CabinetVariantNavKey } from "./nav-keys";

function reachableMenuHrefs(model: CabinetVariantNavModel): Set<string> {
  return new Set([
    ...model.mobileBottom.map((item) => item.href),
    ...model.moreItems().map((item) => item.href),
  ]);
}

describe("cabinetVariantNavModel per drawn variant", () => {
  it.each(DRAWN_CABINET_VARIANT_IDS)("%s mobile bottom matches CAB.nav", (id) => {
    const variant = CABINET_VARIANTS[id];
    const model = cabinetVariantNavModel(variant);
    expect(model.mobileBottomKeys).toEqual(variant.nav);
    expect(model.pinKeys).toEqual(variant.pins);
    expect(model.moreKeys).toEqual(variant.more);
    expect(model.mainNavKey).toBe((variant.mainNav ?? null) as CabinetVariantNavKey | null);
    expect(model.navMoreKey).toBe((variant.navMore ?? null) as CabinetVariantNavKey | null);
  });

  it.each(DRAWN_CABINET_VARIANT_IDS)("%s main action label matches CAB.main", (id) => {
    const variant = CABINET_VARIANTS[id];
    expect(cabinetVariantMainActionHref(variant)).toMatch(/^\//);
    expect(variant.main[1].length).toBeGreaterThan(2);
  });

  it("m3 and k2 expose every section of the default store/company menu in bottom nav or «Ещё»", () => {
    const cases = [
      { id: "m3" as const, desktop: STORE_DESKTOP_NAV },
      { id: "k2" as const, desktop: COMPANY_DESKTOP_NAV },
    ];
    for (const { id, desktop } of cases) {
      const reachable = reachableMenuHrefs(cabinetVariantNavModel(CABINET_VARIANTS[id]));
      for (const item of desktop) {
        expect(
          reachable.has(item.href),
          `${id}: missing «${item.label}» (${item.href})`,
        ).toBe(true);
      }
    }
  });
});