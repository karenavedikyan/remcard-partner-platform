/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { SpecialistWorkingProfileWizard } from "./SpecialistWorkingProfileWizard";
import stepStyles from "./SpecialistWorkingProfileWizard.module.css";

vi.mock("@/components/profile/agent/AgentPhoneField", () => ({
  AgentPhoneField: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <div className="phoneFieldWrap" data-testid="agent-profile-input-phone-wrap">
      <label htmlFor="phone-mock">Телефон</label>
      <input
        id="phone-mock"
        data-testid="agent-profile-input-phone"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  ),
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => null,
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn().mockResolvedValue({ products: [], services: [], stages: [] }),
}));

vi.mock("./SpecialistPresetSection", () => ({
  SpecialistPresetSection: () => null,
}));

const fetchDraft = vi.fn();

vi.mock("@/lib/specialist-r06/api", () => ({
  fetchSpecialistProfileDraft: (...args: unknown[]) => fetchDraft(...args),
  patchSpecialistProfileDraft: vi.fn(),
  finishSpecialistProfile: vi.fn(),
  discardSpecialistProfileDraft: vi.fn(),
}));

vi.mock("@/lib/profile-save", () => ({
  refreshProfile: vi.fn().mockResolvedValue({
    organization: null,
    programs: [],
    user: {
      id: "u1",
      publicId: "RC1",
      displayName: "Контакт Тест",
      city: "Krasnodar",
      specializations: [],
      role: "PRO",
      partnerType: "MASTER",
      description: null,
      catalogStatus: "DRAFT",
      isPublic: false,
      rejectionReason: null,
      badges: [],
      photoUrl: null,
      storeCategories: [],
      areas: [],
      website: null,
      telegram: null,
      whatsapp: null,
      instagram: null,
      vk: null,
      max: null,
      yandex: null,
      publicEmail: null,
      publicPhone: null,
      showFullName: false,
    },
  }),
}));

describe("SpecialistWorkingProfileWizard contacts step", () => {
  beforeEach(() => {
    fetchDraft.mockResolvedValue({
      contractVersion: "r06",
      featureEnabled: true,
      step: 4,
      version: 1,
      hasDraft: true,
      profileComplete: false,
      payload: {
        displayName: "Контакт Тест",
        city: "Krasnodar",
        partnershipContactPhone: "+79186360088",
        partnershipContactEmail: "a@b.ru",
      },
      savedProfile: {
        displayName: "Контакт Тест",
        city: "Krasnodar",
      },
    });
  });

  it("renders two-column contacts grid and omits destructive reset on contacts actions", async () => {
    render(<SpecialistWorkingProfileWizard />);
    await waitFor(() =>
      expect(screen.getByTestId("specialist-profile-contacts-panel")).toBeInTheDocument(),
    );
    const grid = screen.getByTestId("specialist-contacts-two-col");
    expect(grid.className).toContain(stepStyles.contactsTwoCol);
    expect(screen.getByTestId("agent-profile-input-phone")).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Сбросить черновик" })).toBeNull();
    const actions = screen.getByTestId("specialist-contacts-actions");
    expect(actions).toBeInTheDocument();
    expect(actions.querySelector(`.${stepStyles.contactsActionsLeft}`)).toBeTruthy();
    expect(actions.querySelector(`.${stepStyles.contactsActionsRight}`)).toBeTruthy();
  });
});
