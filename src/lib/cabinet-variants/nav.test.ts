// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS, DRAWN_CABINET_VARIANT_IDS } from "./variants";
import { cabinetVariantNavModel } from "./nav";
import { cabinetVariantMainActionHref } from "./nav-keys";
import type { CabinetVariantNavKey } from "./nav-keys";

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
});