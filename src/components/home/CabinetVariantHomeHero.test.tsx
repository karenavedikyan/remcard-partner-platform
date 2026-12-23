import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants";
import { isPartnerOrderVariantId } from "@/lib/partner-orders/types";
import { CabinetVariantHomeHero } from "./CabinetVariantHomeHero";

describe("CabinetVariantHomeHero", () => {
  it("c1: главная кнопка и название варианта", () => {
    const variant = CABINET_VARIANTS.c1;
    render(<CabinetVariantHomeHero variant={variant} />);
    const cta = screen.getByTestId("cabinet-variant-home-main");
    expect(cta.textContent).toContain(variant.main[1]);
    expect(screen.getByText(variant.format)).toBeInTheDocument();
  });

  it("c2: шапку заказов не дублирует (рендер в CabinetVariantHomeOrders)", () => {
    render(<CabinetVariantHomeHero variant={CABINET_VARIANTS.c2} />);
    expect(screen.queryByTestId("cabinet-variant-home-main")).not.toBeInTheDocument();
    expect(isPartnerOrderVariantId("c2")).toBe(true);
  });
});