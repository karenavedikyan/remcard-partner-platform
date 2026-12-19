/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SpecialistWorkingProfileWizard } from "@/components/profile/specialist/SpecialistWorkingProfileWizard";
import { BusinessWorkingProfileWizard } from "@/components/profile/business/BusinessWorkingProfileWizard";
import { PROFILE_LOGO_WIZARD_STEP } from "@/lib/recommendation-profile-focus";
import type { ProProfileResponse } from "@/lib/types";
import styles from "./ProfileEditor.module.css";
import { PROFILE_FOCUS_READY_EVENT } from "@/lib/profile-focus-ready";

vi.mock("@/components/profile/agent/AgentPhoneField", () => ({
  AgentPhoneField: () => null,
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => null,
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn().mockResolvedValue({ products: [], services: [], stages: [] }),
}));

const fetchSpecialistDraft = vi.fn();
vi.mock("@/lib/specialist-r06/api", () => ({
  fetchSpecialistProfileDraft: (...args: unknown[]) => fetchSpecialistDraft(...args),
  patchSpecialistProfileDraft: vi.fn(),
  finishSpecialistProfile: vi.fn(),
  discardSpecialistProfileDraft: vi.fn(),
}));

vi.mock("@/lib/profile-save", () => ({
  refreshProfile: vi.fn().mockResolvedValue(null),
}));

const storeProfile: ProProfileResponse = {
  organization: { id: "o1", name: "Shop", partnerType: "STORE" },
  programs: [],
  user: {
    id: "u1",
    publicId: "RC-STORE",
    displayName: "Shop",
    city: "City",
    specializations: [],
    role: "PRO",
    partnerType: "STORE",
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
};

describe("profile focus=logo", () => {
  beforeEach(() => {
    fetchSpecialistDraft.mockResolvedValue({
      contractVersion: "r06",
      featureEnabled: true,
      step: 3,
      version: 1,
      hasDraft: true,
      profileComplete: false,
      payload: { displayName: "Spec", city: "City" },
      savedProfile: { displayName: "Spec", city: "City" },
    });
  });

  it("specialist wizard opens logo step and marks wpp-logo for focus", async () => {
    const focusField = "logo";
    const applyFocus = () => {
      const el = document.querySelector(`[data-profile-focus="${focusField}"]`);
      if (!el) return;
      el.classList.add(styles.profileFocusPulse);
    };
    window.addEventListener(PROFILE_FOCUS_READY_EVENT, () => applyFocus());

    render(
      <SpecialistWorkingProfileWizard
        forceEditing
        forceStep={PROFILE_LOGO_WIZARD_STEP}
        initialWizardRevealed
      />,
    );

    const logo = await screen.findByTestId("wpp-logo");
    await waitFor(() => expect(logo.classList.contains(styles.profileFocusPulse)).toBe(true));
  });

  it("company wizard shows wpp-logo on logo focus step", async () => {
    render(
      <BusinessWorkingProfileWizard
        initialProfile={storeProfile}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={PROFILE_LOGO_WIZARD_STEP}
      />,
    );
    expect(await screen.findByTestId("wpp-logo")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Вернуться к КП/i })).toBeNull();
  });

  it("return link copy for offer path", async () => {
    const { profileReturnLabelForPath } = await import("@/lib/recommendation-profile-focus");
    expect(profileReturnLabelForPath("/projects/p1/offer")).toBe("← Вернуться к КП");
  });
});