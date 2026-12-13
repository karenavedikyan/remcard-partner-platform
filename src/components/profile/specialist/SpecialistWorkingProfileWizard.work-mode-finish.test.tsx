/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SpecialistWorkingProfileWizard } from "./SpecialistWorkingProfileWizard";

const fetchDraft = vi.fn();
const finishProfile = vi.fn();
const refreshProfile = vi.fn();

vi.mock("@/lib/specialist-r06/api", () => ({
  fetchSpecialistProfileDraft: (...args: unknown[]) => fetchDraft(...args),
  patchSpecialistProfileDraft: vi.fn(),
  finishSpecialistProfile: (...args: unknown[]) => finishProfile(...args),
  discardSpecialistProfileDraft: vi.fn(),
}));

vi.mock("@/lib/profile-save", () => ({
  refreshProfile: (...args: unknown[]) => refreshProfile(...args),
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => <div data-testid="directions-picker" />,
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => <div data-testid="directions-picker-stub" />,
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn().mockResolvedValue({ products: [], services: [], stages: [] }),
}));

vi.mock("@/components/profile/agent/AgentPhoneField", () => ({
  AgentPhoneField: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <input data-testid="agent-profile-input-phone" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

describe("SpecialistWorkingProfileWizard work mode finish", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    refreshProfile.mockResolvedValue({});
    finishProfile.mockResolvedValue({ ok: true });
  });

  it("finishes profile on last step when directions picker is not mounted but ids are valid", async () => {
    const user = userEvent.setup();
    fetchDraft.mockResolvedValue({
      version: 2,
      step: 4,
      profileComplete: false,
      hasDraft: true,
      payload: {
        displayName: "Spec",
        city: "Krasnodar",
        serviceSpecializationIds: ["renovation"],
      },
      savedProfile: {},
    });

    render(<SpecialistWorkingProfileWizard />);
    await waitFor(() =>
      expect(screen.getByTestId("specialist-profile-wizard")).toBeInTheDocument(),
    );
    expect(screen.queryByTestId("directions-picker-stub")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Сохранить профиль" }));

    await waitFor(() => expect(finishProfile).toHaveBeenCalledWith({ expectedVersion: 2 }));
  });
});