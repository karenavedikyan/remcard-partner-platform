// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants/variants";
import { partnerOrderFixtureC3 } from "@/lib/partner-orders/fixtures";
import { partnerOrderMaterialsStepHref } from "@/lib/partner-orders/materials-step";
import { REPAIR_PROJECTS_PURCHASES_HREF } from "@/lib/repair-projects/routes";

describe("partnerOrderMaterialsStepHref", () => {
  const variant = CABINET_VARIANTS.c3;

  it("на шаге «Материалы» у С-3 ведёт на экран покупок", () => {
    const order = partnerOrderFixtureC3({ stageIndex: 2 });
    expect(partnerOrderMaterialsStepHref(variant, order)).toBe(REPAIR_PROJECTS_PURCHASES_HREF);
  });

  it("не показывает ссылку на других шагах", () => {
    const order = partnerOrderFixtureC3({ stageIndex: 1 });
    expect(partnerOrderMaterialsStepHref(variant, order)).toBeNull();
  });
});