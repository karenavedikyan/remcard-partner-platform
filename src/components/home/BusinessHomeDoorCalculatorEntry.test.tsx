import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BusinessHomeDoorCalculatorEntry } from "./BusinessHomeDoorCalculatorEntry";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { AuthUser } from "@/lib/types";
import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";

const ownerUser: AuthUser = {
  id: "owner-1",
  displayName: "Владелец",
  role: "PRO",
  partnerType: "STORE",
  partnerActivities: ["STORE"],
  city: null,
  specializations: [],
  storeCategories: ["doors"],
};

const ownerPro: ProContextSnapshot = {
  role: "ORG_OWNER",
  organization: { id: "org-1", name: "Магазин", partnerType: "STORE", storeCategories: ["doors"] },
  branches: [],
  activeBranch: null,
};

describe("BusinessHomeDoorCalculatorEntry", () => {
  it("links to doors calculator", () => {
    render(
      <CabinetPresentationProvider value={cabinetPresentationFixture(ownerUser, ownerPro)}>
        <BusinessHomeDoorCalculatorEntry />
      </CabinetPresentationProvider>,
    );
    const link = screen.getByTestId("business-home-door-calculator");
    expect(link).toHaveAttribute("href", "/doors-calculator");
    expect(link).toHaveTextContent("Калькулятор дверей");
  });
});