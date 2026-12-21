// @vitest-environment node
import { describe, expect, it } from "vitest";
import { prototypeSpecKeyToPlatformId } from "@/lib/cabinet-variants/spec";
import { resolvePartnerOrdersCabinetVariant } from "@/lib/partner-orders/resolve-variant";

describe("resolvePartnerOrdersCabinetVariant", () => {
  it("возвращает С-3 для плиточника", () => {
    const resolved = resolvePartnerOrdersCabinetVariant({
      partnerType: "MASTER",
      specializations: ["tiles"],
    });
    expect(resolved?.id).toBe("c3");
  });

  it("возвращает null для С-1 (проекты, без partner-orders)", () => {
    expect(
      resolvePartnerOrdersCabinetVariant({
        partnerType: "MASTER",
        specializations: [prototypeSpecKeyToPlatformId(7)],
      }),
    ).toBeNull();
  });
});