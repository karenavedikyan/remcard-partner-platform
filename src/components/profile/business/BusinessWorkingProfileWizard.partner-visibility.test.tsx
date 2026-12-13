/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BusinessWorkingProfileWizard } from "./BusinessWorkingProfileWizard";
import type { ProProfileResponse } from "@/lib/types";

vi.mock("@/components/profile/agent/AgentPhoneField", () => ({
  AgentPhoneField: () => null,
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => null,
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => ({
    products: [{ kind: "product", id: "doors", label: "Двери" }],
    services: [],
    stages: [],
  })),
}));

const persist = vi.fn();

vi.mock("@/lib/profile-working-save", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/profile-working-save")>();
  return {
    ...actual,
    persistWorkingProfileDraft: (...args: unknown[]) => persist(...args),
  };
});

function storeProfile(working: Partial<ProProfileResponse["workingProfile"]>): ProProfileResponse {
  return {
    organization: {
      id: "org-1",
      name: "Магазин Юг",
      catalogStatus: "DRAFT",
      partnerType: "STORE",
      branchCount: 1,
    },
    programs: [],
    workingProfile: {
      productCategoryIds: ["doors"],
      serviceSpecializationIds: [],
      navigatorStageIds: [],
      effectiveProductCategoryIds: ["doors"],
      effectiveServiceSpecializationIds: [],
      effectiveNavigatorStageIds: [],
      primaryDirection: null,
      partnerSearchVisible: true,
      partnerSearchOptIn: false,
      partnerSearchOptInExplicit: false,
      partnerWorkMode: "BOTH",
      areas: [],
      partnershipContactName: "Алексей",
      partnershipContactPhone: "+79001112233",
      partnershipContactEmail: "a@b.c",
      ...working,
    },
    user: {
      id: "u1",
      publicId: "RC-1",
      displayName: "Алексей",
      city: "Краснодар",
      specializations: [],
      role: "PRO",
      partnerType: "STORE",
      partnerActivities: ["STORE"],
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
}

describe("BusinessWorkingProfileWizard partner visibility", () => {
  beforeEach(() => {
    persist.mockReset();
    persist.mockImplementation(async (profile: ProProfileResponse, draft) => ({
      profile: {
        ...profile,
        workingProfile: {
          ...profile.workingProfile!,
          partnerSearchOptIn: draft.partnerSearchOptIn,
          partnerSearchOptInExplicit: true,
          partnerSearchVisible: draft.partnerSearchOptIn,
        },
      },
    }));
  });

  const withoutDirections = {
    productCategoryIds: [],
    serviceSpecializationIds: [],
    effectiveProductCategoryIds: [],
    effectiveServiceSpecializationIds: [],
  };

  it("saves untouched AUTO visible business profile without directions using the actual validator", async () => {
    const user = userEvent.setup();
    const initial = storeProfile({
      ...withoutDirections,
      partnerSearchOptInExplicit: false,
      partnerSearchOptIn: false,
      partnerSearchVisible: true,
    });
    persist.mockResolvedValue({ profile: initial });
    render(
      <BusinessWorkingProfileWizard
        initialProfile={initial} partnerType="STORE" basicsEditable forceEditing forceStep={4}
      />,
    );
    expect(screen.getByRole("checkbox")).toBeChecked();
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    await waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
    expect(persist.mock.calls[0][0]).toBe(initial);
    expect(persist.mock.calls[0][1].partnerSearchOptIn).toBe(true);
    expect(persist.mock.calls[0][2]).toEqual({
      partnerSearchTouched: false,
      validationIntent: "activation",
      validationScope: "full",
    });
    expect(screen.queryByText(/Для видимости в поиске укажите/)).toBeNull();
  });

  it("allows save on explicit ON profile ref without directions when visibility untouched", async () => {
    const user = userEvent.setup();
    const initial = storeProfile({
      ...withoutDirections, partnerSearchOptInExplicit: false, partnerSearchVisible: true,
    });
    const { rerender } = render(
      <BusinessWorkingProfileWizard
        initialProfile={initial} partnerType="STORE" basicsEditable forceEditing forceStep={4}
      />,
    );
    const refreshed = {
      ...initial,
      workingProfile: {
        ...initial.workingProfile!, partnerSearchOptInExplicit: true, partnerSearchOptIn: true,
      },
    };
    persist.mockResolvedValue({ profile: refreshed });
    rerender(
      <BusinessWorkingProfileWizard
        initialProfile={refreshed} partnerType="STORE" basicsEditable forceEditing forceStep={4}
      />,
    );
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    await waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/Для видимости в поиске укажите/)).toBeNull();
  });

  it("requires directions after explicitly returning AUTO checkbox to ON", async () => {
    const user = userEvent.setup();
    render(
      <BusinessWorkingProfileWizard
        initialProfile={storeProfile({
          ...withoutDirections, partnerSearchOptInExplicit: false, partnerSearchVisible: true,
        })}
        partnerType="STORE" basicsEditable forceEditing forceStep={4}
      />,
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox")).toBeChecked();
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    expect(await screen.findByText(/Для видимости в поиске укажите/)).toBeTruthy();
    expect(persist).not.toHaveBeenCalled();
  });

  it("preserves explicit hidden business profile without directions on an unrelated save", async () => {
    const user = userEvent.setup();
    const initial = storeProfile({
      ...withoutDirections,
      partnerSearchOptInExplicit: true,
      partnerSearchOptIn: false,
      partnerSearchVisible: false,
    });
    persist.mockResolvedValue({ profile: initial });
    render(
      <BusinessWorkingProfileWizard
        initialProfile={initial} partnerType="STORE" basicsEditable forceEditing forceStep={4}
      />,
    );
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    await waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
    expect(persist.mock.calls[0][1].partnerSearchOptIn).toBe(false);
    expect(persist.mock.calls[0][2]).toEqual({
      partnerSearchTouched: false,
      validationIntent: "activation",
      validationScope: "full",
    });
  });

  it("shows toggle on review step with prototype copy", async () => {
    render(
      <BusinessWorkingProfileWizard
        initialProfile={storeProfile({})}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={4}
      />,
    );
    expect(await screen.findByTestId("business-partner-search-opt-in")).toBeTruthy();
    expect(screen.getByText("Показывать профиль партнёрам")).toBeTruthy();
    expect(
      screen.getByText(/Поиск внутри RemCard\. Это не публикация в каталоге для клиентов\./),
    ).toBeTruthy();
  });

  it("sends partnerSearchOptIn only after explicit toggle", async () => {
    const user = userEvent.setup();
    render(
      <BusinessWorkingProfileWizard
        initialProfile={storeProfile({ partnerSearchOptInExplicit: true, partnerSearchOptIn: false })}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={4}
      />,
    );
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    await waitFor(() => expect(persist).toHaveBeenCalled());
    expect(persist.mock.calls[0][2]).toEqual({
      partnerSearchTouched: false,
      validationIntent: "activation",
      validationScope: "full",
    });

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    await waitFor(() => expect(persist.mock.calls.length).toBe(2));
    expect(persist.mock.calls[1][2]).toEqual({
      partnerSearchTouched: true,
      validationIntent: "activation",
      validationScope: "full",
    });
    expect(persist.mock.calls[1][1].partnerSearchOptIn).toBe(true);
  });

  it("serializes explicit opt-out as false when user unchecks", async () => {
    const user = userEvent.setup();
    render(
      <BusinessWorkingProfileWizard
        initialProfile={storeProfile({ partnerSearchOptInExplicit: true, partnerSearchOptIn: true })}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={4}
      />,
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    await waitFor(() => expect(persist).toHaveBeenCalled());
    expect(persist.mock.calls[0][2]).toEqual({
      partnerSearchTouched: true,
      validationIntent: "activation",
      validationScope: "full",
    });
    expect(persist.mock.calls[0][1].partnerSearchOptIn).toBe(false);
  });

  it("does not mark partner search touched on save when legacy visible was never explicit", async () => {
    const user = userEvent.setup();
    render(
      <BusinessWorkingProfileWizard
        initialProfile={storeProfile({
          partnerSearchVisible: true,
          partnerSearchOptIn: false,
          partnerSearchOptInExplicit: false,
        })}
        partnerType="STORE"
        basicsEditable
        forceEditing
        forceStep={4}
      />,
    );
    expect(screen.getByRole("checkbox")).toBeChecked();
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    await waitFor(() => expect(persist).toHaveBeenCalled());
    expect(persist.mock.calls[0][2]).toEqual({
      partnerSearchTouched: false,
      validationIntent: "activation",
      validationScope: "full",
    });
  });

  it("resets partner toggle after identity change while editing", async () => {
    const user = userEvent.setup();
    const first = storeProfile({
      partnerSearchOptInExplicit: true,
      partnerSearchOptIn: false,
    });
    const second = {
      ...storeProfile({
        partnerSearchOptInExplicit: true,
        partnerSearchOptIn: true,
      }),
      user: { ...storeProfile({}).user, id: "u2", displayName: "Другой" },
    };

    const { rerender } = render(
      <BusinessWorkingProfileWizard initialProfile={first} partnerType="STORE" basicsEditable />,
    );
    await user.click(screen.getByRole("button", { name: /Редактировать профиль/i }));
    await user.click(screen.getByRole("button", { name: "Продолжить →" }));
    await user.click(screen.getByRole("button", { name: "Пропустить" }));
    await user.click(screen.getByRole("button", { name: "Пропустить" }));
    await user.click(screen.getByRole("button", { name: "Пропустить" }));
    await screen.findByTestId("business-partner-search-opt-in");
    await user.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox")).toBeChecked();

    rerender(
      <BusinessWorkingProfileWizard initialProfile={second} partnerType="STORE" basicsEditable />,
    );
    expect(await screen.findByText(/Другой/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Редактировать профиль/i }));
    await user.click(screen.getByRole("button", { name: "Продолжить →" }));
    await user.click(screen.getByRole("button", { name: "Пропустить" }));
    await user.click(screen.getByRole("button", { name: "Пропустить" }));
    await user.click(screen.getByRole("button", { name: "Пропустить" }));
    await screen.findByTestId("business-partner-search-opt-in");
    expect(screen.getByRole("checkbox")).toBeChecked();
    persist.mockReset();
    await user.click(screen.getByRole("button", { name: /^Сохранить$/ }));
    await waitFor(() => expect(persist).toHaveBeenCalled());
    expect(persist.mock.calls[0][2]).toEqual({
      partnerSearchTouched: false,
      validationIntent: "activation",
      validationScope: "full",
    });
  });

  it("disables toggle when basics are readonly", async () => {
    render(
      <BusinessWorkingProfileWizard
        initialProfile={storeProfile({})}
        partnerType="STORE"
        basicsEditable={false}
        forceEditing
        forceStep={4}
      />,
    );
    expect(await screen.findByRole("checkbox")).toBeDisabled();
  });
});
