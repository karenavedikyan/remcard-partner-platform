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

  it("возвращает М-3 для магазина с направлением m3", () => {
    const resolved = resolvePartnerOrdersCabinetVariant({
      partnerType: "STORE",
      specializations: ["m3"],
    });
    expect(resolved?.id).toBe("m3");
    expect(resolved?.path).toEqual([
      "Замер",
      "КП",
      "Заказ поставщику",
      "Доставка",
      "Установка",
    ]);
  });

  it("возвращает К-2 для компании с направлением k2", () => {
    const resolved = resolvePartnerOrdersCabinetVariant({
      partnerType: "COMPANY",
      specializations: ["k2"],
    });
    expect(resolved?.id).toBe("k2");
    expect(resolved?.list).toBe("Заказы, исполнители, загрузка");
  });

  it("возвращает К-3 для компании с направлением k3", () => {
    const resolved = resolvePartnerOrdersCabinetVariant({
      partnerType: "COMPANY",
      specializations: ["k3"],
    });
    expect(resolved?.id).toBe("k3");
    expect(resolved?.path).toHaveLength(5);
  });
});