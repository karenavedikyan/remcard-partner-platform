import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { THEME_CONTRAST_PAIRS, contrastRatio } from "@/lib/theme-contrast";
import { ProfileDirectionsPicker } from "./ProfileDirectionsPicker";

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => ({
    products: [{ kind: "product", id: "doors", label: "Двери" }],
    services: [{ kind: "service", id: "doors", label: "Монтаж дверей" }],
    stages: [{ kind: "stage", id: "L1-7", label: "⚡ Инженерия" }],
    path: { stages: [], blocks: [] },
  })),
}));

vi.mock("@/components/repair-path/DirectionsRepairPathField", () => ({
  DirectionsRepairPathField: ({ testIdPrefix }: { testIdPrefix?: string }) => (
    <div
      data-testid="directions-repair-path-field"
      data-testid-prefix={testIdPrefix}
    />
  ),
}));

describe("ProfileDirectionsPicker", () => {
  it("chip and lead token pairs meet WCAG contrast on light and dark surfaces", () => {
    for (const theme of ["light", "dark"] as const) {
      const chip = THEME_CONTRAST_PAIRS[theme].profileDirectionsChip;
      const lead = THEME_CONTRAST_PAIRS[theme].profileDirectionsLead;
      expect(contrastRatio(chip.fg, chip.bg)).toBeGreaterThanOrEqual(chip.minRatio);
      expect(contrastRatio(lead.fg, lead.bg)).toBeGreaterThanOrEqual(lead.minRatio);
    }
  });

  it("renders repair-path field after taxonomy loads", async () => {
    render(
      <ProfileDirectionsPicker
        productCategoryIds={[]}
        serviceSpecializationIds={[]}
        navigatorStageIds={[]}
        primaryDirection={null}
        specialistMode
        testIdPrefix="pw-dirs-specialist-path"
        onChangeProducts={vi.fn()}
        onChangeServices={vi.fn()}
        onChangeStages={vi.fn()}
        onChangePrimary={vi.fn()}
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId("directions-repair-path-field")).toBeInTheDocument(),
    );
    expect(screen.getByTestId("directions-repair-path-field")).toHaveAttribute(
      "data-testid-prefix",
      "pw-dirs-specialist-path",
    );
  });

  it("omits primary direction editor in catalog mode", async () => {
    render(
      <ProfileDirectionsPicker
        catalogMode
        productCategoryIds={["doors"]}
        serviceSpecializationIds={[]}
        navigatorStageIds={[]}
        primaryDirection={null}
        onChangeProducts={vi.fn()}
        onChangeServices={vi.fn()}
        onChangeStages={vi.fn()}
        onChangePrimary={vi.fn()}
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId("directions-repair-path-field")).toBeInTheDocument(),
    );
    expect(screen.queryByLabelText(/Основное направление/i)).toBeNull();
  });

  it("shows primary direction select when editors are enabled", async () => {
    render(
      <ProfileDirectionsPicker
        productCategoryIds={["doors"]}
        serviceSpecializationIds={[]}
        navigatorStageIds={[]}
        primaryDirection={null}
        onChangeProducts={vi.fn()}
        onChangeServices={vi.fn()}
        onChangeStages={vi.fn()}
        onChangePrimary={vi.fn()}
      />,
    );
    await waitFor(() =>
      expect(screen.getByLabelText(/Основное направление/i)).toBeInTheDocument(),
    );
  });
});