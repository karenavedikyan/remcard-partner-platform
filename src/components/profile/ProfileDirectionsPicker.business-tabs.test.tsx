/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileDirectionsPicker } from "./ProfileDirectionsPicker";

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => ({
    products: [{ kind: "product", id: "doors", label: "Двери" }],
    services: [{ kind: "service", id: "plumbing", label: "Сантехника" }],
    stages: [],
    path: { stages: [], blocks: [] },
  })),
}));

vi.mock("@/components/repair-path/DirectionsRepairPathField", () => ({
  DirectionsRepairPathField: ({ partnerType }: { partnerType: string }) => (
    <div data-testid="repair-path-field" data-partner-type={partnerType} />
  ),
}));

describe("ProfileDirectionsPicker business tabs", () => {
  it("uses repair-path field for store/company (businessTabbedPick is ignored)", async () => {
    render(
      <ProfileDirectionsPicker
        tileLayout
        businessTabbedPick
        omitLead
        partnerType="STORE"
        productCategoryIds={[]}
        serviceSpecializationIds={[]}
        navigatorStageIds={[]}
        primaryDirection={null}
        onChangeProducts={vi.fn()}
        onChangeServices={vi.fn()}
        onChangeStages={vi.fn()}
        onChangePrimary={vi.fn()}
      />,
    );

    await waitFor(() => expect(screen.getByTestId("repair-path-field")).toBeInTheDocument());
    expect(screen.getByTestId("repair-path-field")).toHaveAttribute("data-partner-type", "STORE");
    expect(screen.queryByTestId("business-direction-group-tabs")).toBeNull();
  });
});