/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { SpecialistWorkingProfileWizard } from "./SpecialistWorkingProfileWizard";

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn().mockResolvedValue({
    products: [],
    services: [
      { kind: "service", id: "renovation", label: "Ремонт под ключ" },
      { kind: "service", id: "doors", label: "Двери" },
    ],
    stages: [{ kind: "stage", id: "L1-0", label: "Диагностика" }],
    path: { stages: [], blocks: [] },
  }),
}));

vi.mock("@/components/profile/agent/AgentPhoneField", () => ({
  AgentPhoneField: () => null,
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => <div data-testid="pw-dirs-specialist-path-stub" />,
}));

const fetchDraft = vi.fn();

vi.mock("@/lib/specialist-r06/api", () => ({
  fetchSpecialistProfileDraft: (...args: unknown[]) => fetchDraft(...args),
  patchSpecialistProfileDraft: vi.fn(),
  finishSpecialistProfile: vi.fn(),
  discardSpecialistProfileDraft: vi.fn(),
}));

vi.mock("@/lib/profile-save", () => ({
  refreshProfile: vi.fn().mockResolvedValue(null),
}));

describe("SpecialistWorkingProfileWizard directions", () => {
  beforeEach(() => {
    fetchDraft.mockResolvedValue({
      contractVersion: "r06",
      featureEnabled: true,
      step: 2,
      version: 1,
      hasDraft: true,
      profileComplete: false,
      payload: {
        displayName: "Алексей",
        city: "Казань",
        serviceSpecializationIds: [],
      },
      savedProfile: { displayName: "Алексей", city: "Казань" },
    });
  });

  it("shows repair-path directions on the specialization step", async () => {
    render(<SpecialistWorkingProfileWizard />);
    expect(
      await screen.findByRole("heading", { name: /как вы работаете/i }),
    ).toBeInTheDocument();
    expect(await screen.findByTestId("pw-dirs-specialist-path-stub")).toBeInTheDocument();
  });
});