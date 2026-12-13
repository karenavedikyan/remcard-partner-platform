/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BusinessWorkingProfileWizard } from "./BusinessWorkingProfileWizard";
import type { ProProfileResponse } from "@/lib/types";
import { revealProfileWizardFromEmpty } from "@/components/profile/empty-state/profileEmptyTestHelpers";
import { businessWizardCopy } from "@/lib/business-profile/wizard-copy";

vi.mock("@/components/profile/agent/AgentPhoneField", () => ({
  AgentPhoneField: () => null,
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => null,
}));

vi.mock("@/components/partners/PartnerSearchResultCard", () => ({
  PartnerSearchResultCard: ({ partner }: { partner: { tagline?: string | null } }) => (
    <article data-testid="partner-wizard-public-preview-card" data-tagline={partner.tagline ?? ""} />
  ),
}));

const persist = vi.fn();

vi.mock("@/lib/profile-working-save", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/profile-working-save")>();
  return {
    ...actual,
    persistWorkingProfileDraft: (...args: unknown[]) => persist(...args),
  };
});

function baseProfile(partnerType: "STORE" | "COMPANY"): ProProfileResponse {
  return {
    organization: { id: "org1", name: "Оптовик", catalogStatus: "DRAFT", partnerType, branchCount: 0 },
    programs: [],
    user: {
      id: "u1",
      publicId: "RC1",
      displayName: "Иван",
      city: "Краснодар",
      specializations: ["tiles"],
      role: "PRO",
      partnerType,
      description: null,
      catalogStatus: "DRAFT",
      isPublic: false,
      rejectionReason: null,
      badges: [],
      photoUrl: null,
      storeCategories: ["doors"],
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
    workingProfile: {
      productCategoryIds: ["doors"],
      serviceSpecializationIds: ["tiles"],
      navigatorStageIds: [],
      primaryDirection: null,
      effectiveProductCategoryIds: ["doors"],
      effectiveServiceSpecializationIds: ["tiles"],
      partnerSearchVisible: false,
      partnerSearchOptIn: false,
      partnerSearchOptInExplicit: false,
      workingDirectionsTouched: false,
      partnerWorkMode: null,
      areas: [],
      partnershipContactName: null,
      partnershipContactPhone: null,
      partnershipContactEmail: null,
    },
  };
}

describe("BusinessWorkingProfileWizard partner public step", () => {
  beforeEach(() => {
    persist.mockReset();
    persist.mockImplementation(async (_p, draft) => ({
      profile: {
        ...baseProfile("STORE"),
        workingProfile: {
          ...baseProfile("STORE").workingProfile!,
          tagline: draft.tagline,
          about: draft.description,
        },
      },
    }));
  });

  it.each([
    ["STORE", "STORE" as const],
    ["COMPANY", "COMPANY" as const],
  ])("shows Для партнёров step for %s", async (_label, partnerType) => {
    render(
      <BusinessWorkingProfileWizard
        initialProfile={baseProfile(partnerType)}
        partnerType={partnerType}
        basicsEditable
        forceEditing
        forceStep={2}
      />,
    );
    expect(await screen.findByTestId("working-profile-partner-public-panel")).toBeInTheDocument();
    expect(screen.getByText("Для партнёров")).toBeInTheDocument();
  });

  it("keeps five business steps and does not affect unrelated roles", () => {
    expect(businessWizardCopy("STORE").steps).toHaveLength(5);
    expect(businessWizardCopy("COMPANY").steps[2]).toBe("Для партнёров");
  });

  it("updates tagline counter and preview", async () => {
    const user = userEvent.setup();
    render(
      <BusinessWorkingProfileWizard
        initialProfile={baseProfile("STORE")}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={2}
      />,
    );
    const input = await screen.findByTestId("wpp-input-tagline");
    await user.type(input, "Со склада");
    expect(screen.getByTestId("wpp-tagline-counter")).toHaveTextContent("9");
    expect(screen.getByTestId("partner-wizard-public-preview-card")).toHaveAttribute(
      "data-tagline",
      "Со склада",
    );
  });

  it("shows brands field only for store", async () => {
    render(
      <BusinessWorkingProfileWizard
        initialProfile={baseProfile("STORE")}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={2}
      />,
    );
    expect(await screen.findByTestId("wpp-input-brands")).toBeInTheDocument();
  });

  it("omits brands field for company", async () => {
    render(
      <BusinessWorkingProfileWizard
        initialProfile={baseProfile("COMPANY")}
        partnerType="COMPANY"
        basicsEditable
        forceEditing
        forceStep={2}
      />,
    );
    await screen.findByTestId("working-profile-partner-public-panel");
    expect(screen.queryByTestId("wpp-input-brands")).toBeNull();
  });

  it("allows skip on partner public step", async () => {
    persist.mockResolvedValue({ profile: baseProfile("STORE") });
    const user = userEvent.setup();
    render(
      <BusinessWorkingProfileWizard
        initialProfile={baseProfile("STORE")}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={2}
      />,
    );
  await screen.findByTestId("working-profile-partner-public-panel");
    await user.click(screen.getByRole("button", { name: "Пропустить" }));
    await waitFor(() => {
      expect(screen.getByTestId("business-profile-contacts-panel")).toBeInTheDocument();
    });
  });

  it("survives profile without public fields from API", async () => {
    render(
      <BusinessWorkingProfileWizard
        initialProfile={baseProfile("STORE")}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={2}
      />,
    );
    const input = await screen.findByTestId("wpp-input-tagline");
    expect(input).toHaveValue("");
  });

  it("sends only changed public fields on save", async () => {
    persist.mockResolvedValue({ profile: baseProfile("STORE") });
    const user = userEvent.setup();
    render(
      <BusinessWorkingProfileWizard
        initialProfile={baseProfile("STORE")}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={2}
      />,
    );
    await user.type(await screen.findByTestId("wpp-input-tagline"), "Новая строка");
    await user.click(screen.getByRole("button", { name: "Сохранить" }));
    await waitFor(() => expect(persist).toHaveBeenCalled());
    const draft = persist.mock.calls[0]?.[1] as { tagline: string };
    expect(draft.tagline).toContain("Новая строка");
  });

  it("renders five steps in journey for store from empty intro", async () => {
    render(
      <BusinessWorkingProfileWizard
        initialProfile={{
          ...baseProfile("STORE"),
          organization: { id: "o", name: "", catalogStatus: "DRAFT", partnerType: "STORE", branchCount: 0 },
          user: { ...baseProfile("STORE").user, displayName: "", city: "" },
        }}
        partnerType="STORE"
        basicsEditable
      />,
    );
    await revealProfileWizardFromEmpty();
    expect(screen.getAllByText("Для партнёров").length).toBeGreaterThan(0);
    expect(screen.getByText("Шаг 1 из 5")).toBeInTheDocument();
  });
});