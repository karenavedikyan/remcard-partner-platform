import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileDirectionsPicker } from "./ProfileDirectionsPicker";

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => ({
    products: [],
    services: [
      { kind: "service", id: "a", label: "Alpha service" },
      { kind: "service", id: "b", label: "Beta service" },
    ],
    stages: [],
    path: { stages: [], blocks: [] },
  })),
}));

vi.mock("@/components/repair-path/DirectionsRepairPathField", () => ({
  DirectionsRepairPathField: ({ serviceSpecializationIds }: { serviceSpecializationIds: string[] }) => (
    <div data-testid="repair-path-order" data-services={serviceSpecializationIds.join(",")} />
  ),
}));

describe("ProfileDirectionsPicker ordering", () => {
  it("passes selected service ids to repair-path field", async () => {
    render(
      <ProfileDirectionsPicker
        specialistMode
        productCategoryIds={[]}
        serviceSpecializationIds={["b", "a"]}
        navigatorStageIds={[]}
        primaryDirection={null}
        onChangeProducts={vi.fn()}
        onChangeServices={vi.fn()}
        onChangeStages={vi.fn()}
        onChangePrimary={vi.fn()}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("repair-path-order")).toBeInTheDocument());
    expect(screen.getByTestId("repair-path-order")).toHaveAttribute("data-services", "b,a");
  });
});