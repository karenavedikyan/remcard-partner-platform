// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS } from "./variants";
import { resolveEffectiveCabinetVariant } from "./resolve-effective";
import type { CabinetVariantId } from "./types";

describe("resolveEffectiveCabinetVariant", () => {
  it("prefers a valid manual variant over auto resolution", () => {
    const resolved = resolveEffectiveCabinetVariant({
      manualVariantId: "c1",
      profile: { partnerType: "MASTER", specializations: ["36"] },
    });
    expect(resolved?.id).toBe("c1");
  });

  it("ignores manual variant when partner type disagrees", () => {
    const resolved = resolveEffectiveCabinetVariant({
      manualVariantId: "m3" satisfies CabinetVariantId,
      profile: { partnerType: "MASTER", specializations: ["25"] },
    });
    expect(resolved?.id).toBe("c2");
  });

  it("falls back to auto when manual id is unknown", () => {
    const resolved = resolveEffectiveCabinetVariant({
      manualVariantId: "unknown",
      profile: { partnerType: "STORE", specializations: ["m3"] },
    });
    expect(resolved?.id).toBe("m3");
    expect(CABINET_VARIANTS.m3.role).toBe("store");
  });
});