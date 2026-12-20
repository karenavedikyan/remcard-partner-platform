import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RepairProjectKpBrand } from "@/components/repair-projects/RepairProjectKpBrand";
import "@/components/repair-projects/repair-projects.global.css";

describe("RepairProjectKpBrand", () => {
  it("renders only logo or initials and name (no about · city line)", () => {
    const { container } = render(
      <RepairProjectKpBrand name="ООО «Демо Ремонт»" logoUrl={null} />,
    );
    const brand = container.querySelector("[data-testid='rt-kp-brand']");
    expect(brand).toBeTruthy();
    expect(brand?.querySelector("small")).toBeNull();
    expect(brand?.querySelectorAll("strong")).toHaveLength(1);
    expect(brand?.querySelector("strong")?.textContent).toBe("ООО «Демо Ремонт»");
  });
});