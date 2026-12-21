import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CABINET_VARIANTS, DRAWN_CABINET_VARIANT_IDS } from "@/lib/cabinet-variants";
import { CabinetVariantHomeHero } from "./CabinetVariantHomeHero";

describe("CabinetVariantHomeHero", () => {
  it.each(DRAWN_CABINET_VARIANT_IDS)("%s main button label matches CAB.main", (id) => {
    const variant = CABINET_VARIANTS[id];
    render(<CabinetVariantHomeHero variant={variant} />);
    const cta = screen.getByTestId("cabinet-variant-home-main");
    expect(cta.textContent).toContain(variant.main[1]);
  });
});