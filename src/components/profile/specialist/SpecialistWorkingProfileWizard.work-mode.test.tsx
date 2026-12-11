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
  }),
}));

vi.mock("@/components/profile/agent/AgentPhoneField", () => ({
  AgentPhoneField: () => null,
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

describe("SpecialistWorkingProfileWizard work mode", () => {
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

  it("shows work-mode picker on the specialization step with profile title", async () => {
    render(<SpecialistWorkingProfileWizard />);
    expect(
      await screen.findByRole("heading", { name: /как вы работаете/i }),
    ).toBeInTheDocument();
    expect(await screen.findByTestId("sp-wm-picker")).toBeInTheDocument();
  });

  it("restores a saved turnkey choice in the picker", async () => {
    fetchDraft.mockResolvedValueOnce({
      contractVersion: "r06",
      featureEnabled: true,
      step: 2,
      version: 1,
      hasDraft: true,
      profileComplete: false,
      payload: {
        displayName: "Алексей",
        city: "Казань",
        serviceSpecializationIds: ["renovation", "doors"],
      },
      savedProfile: {
        displayName: "Алексей",
        city: "Казань",
        serviceSpecializationIds: ["renovation", "doors"],
      },
    });
    render(<SpecialistWorkingProfileWizard />);
    expect(await screen.findByTestId("sp-wm-turnkey")).toBeChecked();
    expect(screen.getByTestId("sp-wm-kinds")).toBeChecked();
  });
});