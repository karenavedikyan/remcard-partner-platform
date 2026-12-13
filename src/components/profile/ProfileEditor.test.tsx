/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileEditor } from "./ProfileEditor";
import { ownerProfileCabinetAccess } from "@/lib/profile-cabinet-access";
import type { ProProfileResponse } from "@/lib/types";
import { fetchPartnerTaxonomy } from "@/lib/partner-taxonomy";
import { persistWorkingProfileDraft } from "@/lib/profile-working-save";
import { submitProfileForModerationReview } from "@/lib/profile-save";

const pushMock = vi.fn();
let mockSearchParams = new URLSearchParams("");

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: pushMock, replace: vi.fn() }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/profile",
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/lib/profile-working-save", () => ({
  persistWorkingProfileDraft: vi.fn(),
  validateWorkingProfileDraft: vi.fn(() => null),
  workingProfileMissingFields: vi.fn(() => []),
  workingProfileCabinetReady: vi.fn(() => true),
  workingProfileComplete: vi.fn(() => true),
}));

vi.mock("@/lib/profile-save", () => ({
  persistProfileDraft: vi.fn(),
  submitProfileForModerationReview: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn().mockResolvedValue({
    notes: [],
    organization: { id: "o1", name: "Shop", branches: [] },
    summary: { totalEmployees: 0, byRole: { MANAGER: 0, SELLER: 0, VIEWER: 0 }, pendingInvites: 0 },
    branches: [],
    myRole: "ORG_OWNER",
    viewer: { userId: "u1", isOrgOwner: true, canManageEmployeesByBranchId: {} },
  }),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
}));

vi.mock("./NotificationSettingsPanel", () => ({
  NotificationSettingsPanel: () => <div data-testid="notif-panel" />,
}));

vi.mock("@/components/consent/ProfAnalyticsConsentUi", () => ({
  ProfAnalyticsConsentProfileSetting: () => null,
}));

vi.mock("./ProfileBranchesSection", () => ({
  ProfileBranchesSection: () => <div data-testid="branches-section" />,
}));

vi.mock("./ProfileTeamSection", () => ({
  ProfileTeamSection: () => <div data-testid="team-section" />,
}));

vi.mock("./specialist/SpecialistProfileSection", () => ({
  SpecialistProfileSection: () => <div data-testid="specialist-profile-section" />,
}));

vi.mock("./specialist/SpecialistCatalogSection", () => ({
  SpecialistCatalogSection: ({ catalogPublicName }: { catalogPublicName: string }) => (
    <div data-testid="catalog-public-name">{catalogPublicName}</div>
  ),
}));

vi.mock("@/lib/specialist-r06/api", () => ({
  fetchSpecialistR06Status: () =>
    Promise.resolve({
      featureEnabled: false,
      eligible: false,
      profileComplete: false,
    }),
}));

vi.mock("@/lib/agent-profile/api", () => ({
  fetchAgentProfileStatus: () =>
    Promise.resolve({ featureEnabled: false, eligible: false, hasAgentActivity: false }),
}));

vi.mock("./ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: ({
    serviceSpecializationIds,
    productCategoryIds,
  }: {
    serviceSpecializationIds: string[];
    productCategoryIds: string[];
  }) => (
    <div
      data-testid="catalog-directions"
      data-services={serviceSpecializationIds.join(",")}
      data-products={productCategoryIds.join(",")}
    />
  ),
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn().mockResolvedValue({
    products: [],
    services: [],
    stages: [],
    path: { stages: [], serviceBlocks: [], productBlocks: [] },
  }),
  fetchPublicPartnerTaxonomy: vi.fn().mockResolvedValue({
    products: [],
    services: [],
    stages: [],
    path: { stages: [], serviceBlocks: [], productBlocks: [] },
  }),
}));

vi.mock("@/components/repair-path/DirectionsRepairPathField", async () => {
  const { MockDirectionsRepairPathField } = await import(
    "@/test-utils/mock-directions-repair-path-field"
  );
  return { DirectionsRepairPathField: MockDirectionsRepairPathField };
});

const cabinetAccess = ownerProfileCabinetAccess();

const initial: ProProfileResponse = {
  organization: null,
  programs: [],
  workingProfile: {
    productCategoryIds: ["doors"],
    serviceSpecializationIds: ["doors"],
    navigatorStageIds: ["L1-7"],
    primaryDirection: null,
    effectiveProductCategoryIds: ["doors"],
    effectiveServiceSpecializationIds: ["doors"],
    effectiveNavigatorStageIds: ["L1-7"],
    partnerSearchVisible: false,
    partnerSearchOptIn: false,
    partnerSearchOptInExplicit: false,
    workingProductDirectionsTouched: false,
    workingServiceDirectionsTouched: false,
    workingNavigatorStagesTouched: false,
    partnerWorkMode: null,
    areas: [],
    partnershipContactName: null,
    partnershipContactPhone: null,
    partnershipContactEmail: null,
  },
  user: {
    id: "u1",
    publicId: "RC1",
    displayName: "Иван",
    city: "Москва",
    specializations: ["L1-0"],
    role: "PRO",
    partnerType: "MASTER",
    description: null,
    catalogStatus: "PENDING",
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

describe("ProfileEditor", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams("");
    vi.mocked(fetchPartnerTaxonomy).mockResolvedValue({
      products: [],
      services: [],
      stages: [],
      path: { stages: [], serviceBlocks: [], productBlocks: [] },
    });
    vi.mocked(persistWorkingProfileDraft).mockReset();
    vi.mocked(submitProfileForModerationReview).mockReset();
    pushMock.mockReset();
    pushMock.mockImplementation((href: string) => {
      const qs = href.includes("?") ? href.split("?")[1] : "";
      mockSearchParams = new URLSearchParams(qs);
    });
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not show false unsaved basics banner for legacy org owner on load", () => {
    const legacyOrg: ProProfileResponse = {
      organization: {
        id: "org-opt",
        name: "ОПТОВИК",
        catalogStatus: "APPROVED",
        partnerType: "STORE",
        branchCount: 6,
        storeCategories: ["doors", "flooring", "handles"],
        specializations: [],
      },
      programs: [],
      catalogPublication: {
        catalogEntity: "organization",
        isLivePublic: true,
        draftPending: false,
        published: {
          description: null,
          specializations: [],
          storeCategories: ["doors", "flooring", "handles"],
          website: null,
          telegram: null,
          publicEmail: null,
          publicPhone: null,
        },
      },
      workingProfile: {
        productCategoryIds: [],
        serviceSpecializationIds: [],
        navigatorStageIds: [],
        primaryDirection: null,
        effectiveProductCategoryIds: ["doors", "flooring", "handles"],
        effectiveServiceSpecializationIds: [],
        effectiveNavigatorStageIds: ["L1-1", "L1-2", "L1-3", "L1-4", "L1-5", "L1-6", "L1-7", "L1-8", "L1-9"],
        partnerSearchVisible: true,
        partnerSearchOptIn: false,
        partnerSearchOptInExplicit: false,
        workingProductDirectionsTouched: false,
        workingServiceDirectionsTouched: false,
        workingNavigatorStagesTouched: false,
        partnerWorkMode: null,
        areas: ["Краснодар, Анапа, Новороссийск"],
        partnershipContactName: null,
        partnershipContactPhone: null,
        partnershipContactEmail: null,
      },
      user: {
        ...initial.user,
        partnerType: "STORE",
        catalogStatus: "APPROVED",
        isPublic: true,
        specializations: ["L1-1", "L1-2", "L1-3", "L1-4", "L1-5", "L1-6", "L1-7", "L1-8", "L1-9"],
        storeCategories: ["doors", "flooring", "handles"],
        description: null,
      },
    };
    const { rerender } = render(<ProfileEditor cabinetAccess={cabinetAccess} initial={legacyOrg} />);
    expect(
      screen.queryByText(/Есть несохранённые изменения в основных данных/i),
    ).not.toBeInTheDocument();
    rerender(<ProfileEditor cabinetAccess={cabinetAccess} initial={{ ...legacyOrg, programs: [...legacyOrg.programs] }} />);
    expect(
      screen.queryByText(/Есть несохранённые изменения в основных данных/i),
    ).not.toBeInTheDocument();
  });

  it("legacy production areas: equivalent separators stay clean; edit and revert dirty cycle", async () => {
    const ui = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const legacyOrg: ProProfileResponse = {
      organization: null,
      programs: [],
      workingProfile: {
        productCategoryIds: [],
        serviceSpecializationIds: [],
        navigatorStageIds: [],
        primaryDirection: null,
        effectiveProductCategoryIds: ["doors"],
        effectiveServiceSpecializationIds: [],
        effectiveNavigatorStageIds: [],
        partnerSearchVisible: false,
        partnerSearchOptIn: false,
        partnerSearchOptInExplicit: false,
        workingProductDirectionsTouched: false,
        workingServiceDirectionsTouched: false,
        workingNavigatorStagesTouched: false,
        partnerWorkMode: null,
        areas: ["Краснодар, Анапа, Новороссийск"],
        partnershipContactName: null,
        partnershipContactPhone: null,
        partnershipContactEmail: null,
      },
      user: { ...initial.user, partnerType: "MASTER" },
    };
    mockSearchParams = new URLSearchParams("section=basics");
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={legacyOrg} section="basics" />);
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    const areas = screen.getByLabelText(/Территории обслуживания/i);
    await ui.clear(areas);
    await ui.type(areas, "Краснодар; Анапа\nНовороссийск");
    confirmSpy.mockClear();
    await ui.click(screen.getByRole("tab", { name: /Каталог RemCard/i }));
    expect(confirmSpy).not.toHaveBeenCalled();

    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    const areasAgain = screen.getByLabelText(/Территории обслуживания/i);
    await ui.clear(areasAgain);
    await ui.type(areasAgain, "Краснодар, Анапа, Новороссийск, Сочи");
    confirmSpy.mockClear();
    await ui.click(screen.getByRole("tab", { name: /Каталог RemCard/i }));
    expect(confirmSpy).toHaveBeenCalled();

    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    const areasRevert = screen.getByLabelText(/Территории обслуживания/i);
    await ui.clear(areasRevert);
    await ui.type(areasRevert, "Краснодар\nАнапа\nНовороссийск");
    confirmSpy.mockClear();
    await ui.click(screen.getByRole("tab", { name: /Каталог RemCard/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("after save with legacy areas GET stays clean", async () => {
    const ui = userEvent.setup();
    const legacyOrg: ProProfileResponse = {
      organization: null,
      programs: [],
      workingProfile: {
        productCategoryIds: ["doors"],
        serviceSpecializationIds: ["doors"],
        navigatorStageIds: ["L1-7"],
        primaryDirection: null,
        effectiveProductCategoryIds: ["doors"],
        effectiveServiceSpecializationIds: ["doors"],
        effectiveNavigatorStageIds: ["L1-7"],
        partnerSearchVisible: false,
        partnerSearchOptIn: false,
        partnerSearchOptInExplicit: false,
        workingProductDirectionsTouched: false,
        workingServiceDirectionsTouched: false,
        workingNavigatorStagesTouched: false,
        partnerWorkMode: null,
        areas: ["Краснодар, Анапа, Новороссийск"],
        partnershipContactName: null,
        partnershipContactPhone: null,
        partnershipContactEmail: null,
      },
      user: { ...initial.user, partnerType: "MASTER" },
    };
    vi.mocked(persistWorkingProfileDraft).mockResolvedValue({
      profile: {
        ...legacyOrg,
        workingProfile: {
          ...legacyOrg.workingProfile!,
          areas: ["Краснодар, Анапа, Новороссийск"],
        },
      },
    });
    mockSearchParams = new URLSearchParams("section=basics");
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={legacyOrg} section="basics" />);
    await ui.click(screen.getByRole("button", { name: /Сохранить основные данные/i }));
    await waitFor(() => expect(persistWorkingProfileDraft).toHaveBeenCalled());
    expect(
      screen.queryByText(/Есть несохранённые изменения в основных данных/i),
    ).not.toBeInTheDocument();
  });

  it("basics to catalog without edits does not confirm leave", async () => {
    const ui = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm");
    const legacyOrg: ProProfileResponse = {
      organization: null,
      programs: [],
      workingProfile: {
        productCategoryIds: [],
        serviceSpecializationIds: [],
        navigatorStageIds: [],
        primaryDirection: null,
        effectiveProductCategoryIds: ["doors"],
        effectiveServiceSpecializationIds: [],
        effectiveNavigatorStageIds: [],
        partnerSearchVisible: false,
        partnerSearchOptIn: false,
        partnerSearchOptInExplicit: false,
        workingProductDirectionsTouched: false,
        workingServiceDirectionsTouched: false,
        workingNavigatorStagesTouched: false,
        partnerWorkMode: null,
        areas: ["Краснодар, Анапа, Новороссийск"],
        partnershipContactName: null,
        partnershipContactPhone: null,
        partnershipContactEmail: null,
      },
      user: { ...initial.user },
    };
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={legacyOrg} />);
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    confirmSpy.mockClear();
    await ui.click(screen.getByRole("tab", { name: /Каталог RemCard/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("opens overview by default with working profile block", () => {
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} returnTo="/invite/abc" />);
    expect(screen.getByRole("heading", { name: /Рабочий профиль/i })).toBeInTheDocument();
    expect(screen.getByText(/Пусть новые клиенты найдут вас/i)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Обзор/i })).toHaveAttribute("aria-selected", "true");
  });

  it("allows saving basics while catalog publication is pending review", async () => {
    const ui = userEvent.setup();
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} returnTo="/invite/abc" />);
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    expect(screen.getByRole("button", { name: /Сохранить основные данные/i })).not.toBeDisabled();
    expect(screen.getByRole("link", { name: /Вернуться/i })).toHaveAttribute("href", "/invite/abc");
  });

  it("preserves unsaved basics input when switching sections", async () => {
    const ui = userEvent.setup();
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} />);
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    const nameInput = screen.getByLabelText(/Имя представителя/i);
    await ui.clear(nameInput);
    await ui.type(nameInput, "Новое имя");
    await ui.click(screen.getByRole("tab", { name: /Обзор/i }));
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    expect(screen.getByLabelText(/Имя представителя/i)).toHaveValue("Новое имя");
  });

  it("uses router.push when changing tabs", async () => {
    const ui = userEvent.setup();
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} />);
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    expect(pushMock).toHaveBeenCalledWith("/profile?section=basics", { scroll: false });
  });

  it("warns before leaving basics with unsaved changes and keeps input when cancelled", async () => {
    const ui = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValueOnce(false);
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} />);
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    await ui.clear(screen.getByLabelText(/Имя представителя/i));
    await ui.type(screen.getByLabelText(/Имя представителя/i), "Черновик H2");
    pushMock.mockClear();
    await ui.click(screen.getByRole("tab", { name: /Обзор/i }));
    expect(confirmSpy).toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Имя представителя/i)).toHaveValue("Черновик H2");
  });

  it("does not warn when leaving basics after save", async () => {
    const ui = userEvent.setup();
    vi.mocked(persistWorkingProfileDraft).mockResolvedValue({ profile: initial });
    const confirmSpy = vi.spyOn(window, "confirm");
    mockSearchParams = new URLSearchParams("section=basics");
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} section="basics" />);
    await ui.clear(screen.getByLabelText(/Имя представителя/i));
    await ui.type(screen.getByLabelText(/Имя представителя/i), "Сохранённое имя");
    await ui.click(screen.getByRole("button", { name: /Сохранить основные данные/i }));
    await waitFor(() => {
      expect(persistWorkingProfileDraft).toHaveBeenCalled();
    });
    confirmSpy.mockClear();
    await ui.click(screen.getByRole("tab", { name: /Обзор/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(pushMock).toHaveBeenCalledWith("/profile", { scroll: false });
  });

  it("keeps unsaved name when initial prop is rerendered with new object", async () => {
    const ui = userEvent.setup();
    const { rerender } = render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} />);
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    const nameInput = screen.getByLabelText(/Имя представителя/i);
    await ui.clear(nameInput);
    await ui.type(nameInput, "Несохраненное имя");
    await waitFor(() => {
      expect(screen.getByLabelText(/Имя представителя/i)).toHaveValue("Несохраненное имя");
    });
    rerender(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={{
          ...initial,
          user: { ...initial.user, displayName: "Иван" },
        }}
      />,
    );
    expect(screen.getByLabelText(/Имя представителя/i)).toHaveValue("Несохраненное имя");
  });

  it("resets form when signed-in user changes", async () => {
    const ui = userEvent.setup();
    const { rerender } = render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} />);
    await ui.click(screen.getByRole("tab", { name: /Основные данные/i }));
    await ui.clear(screen.getByLabelText(/Имя представителя/i));
    await ui.type(screen.getByLabelText(/Имя представителя/i), "Несохраненное имя");
    rerender(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={{
          ...initial,
          user: { ...initial.user, id: "u2", displayName: "Пётр" },
        }}
      />,
    );
    expect(screen.getByLabelText(/Имя представителя/i)).toHaveValue("Пётр");
  });

  it("follows searchParams when simulating browser history", () => {
    mockSearchParams = new URLSearchParams("section=basics");
    const { rerender } = render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} section="basics" />);
    expect(screen.getByRole("tab", { name: /Основные данные/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    mockSearchParams = new URLSearchParams("");
    rerender(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} section="overview" />);
    expect(screen.getByRole("tab", { name: /Обзор/i })).toHaveAttribute("aria-selected", "true");
  });

  it("shows PENDING org five-step catalog pending view without resubmit button", () => {
    mockSearchParams = new URLSearchParams("section=catalog");
    render(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={{
          ...initial,
          catalogPublication: {
            catalogEntity: "organization",
            isLivePublic: false,
            draftPending: false,
            published: {
              description: null,
              specializations: [],
              storeCategories: ["doors"],
              website: null,
              telegram: null,
              publicEmail: null,
              publicPhone: null,
            },
          },
          user: {
            ...initial.user,
            catalogStatus: "PENDING",
            partnerType: "STORE",
            partnerActivities: ["STORE"],
            specializations: ["electrician"],
            storeCategories: ["plumbing"],
          },
          organization: {
            id: "o1",
            name: "Shop",
            catalogStatus: "PENDING",
            partnerType: "STORE",
            branchCount: 1,
            specializations: ["tiles"],
            storeCategories: ["doors"],
          },
        }}
        section="catalog"
      />,
    );
    expect(screen.getByTestId("specialist-catalog-pending")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Отправить на проверку/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId("organization-catalog-wizard")).not.toBeInTheDocument();
  });

  it("store without organization shows catalog prerequisite, not legacy expand panel", () => {
    mockSearchParams = new URLSearchParams("section=catalog");
    render(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={{
          ...initial,
          user: {
            ...initial.user,
            catalogStatus: "DRAFT",
            partnerType: "STORE",
            partnerActivities: ["STORE"],
            storeCategories: ["doors"],
          },
        }}
        section="catalog"
      />,
    );
    expect(screen.getByTestId("business-catalog-go-basics")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Подготовить профиль к публикации/i }),
    ).not.toBeInTheDocument();
  });

  it("organization catalog wizard uses org directions, not owner user arrays", async () => {
    mockSearchParams = new URLSearchParams("section=catalog");
    const ui = userEvent.setup();
    render(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={{
          ...initial,
          catalogPublication: {
            catalogEntity: "organization",
            isLivePublic: false,
            draftPending: false,
            published: {
              description: null,
              specializations: [],
              storeCategories: [],
              website: null,
              telegram: null,
              publicEmail: null,
              publicPhone: null,
            },
          },
          user: {
            ...initial.user,
            partnerType: "COMPANY",
            partnerActivities: ["COMPANY"],
            specializations: ["electrician"],
            storeCategories: ["plumbing"],
          },
          organization: {
            id: "o1",
            name: "Shop",
            catalogStatus: "DRAFT",
            partnerType: "COMPANY",
            branchCount: 1,
            publicCatalogCity: "Краснодар",
            specializations: ["tiles"],
            storeCategories: ["doors"],
          },
        }}
        section="catalog"
      />,
    );
    expect(screen.getByTestId("organization-catalog-wizard")).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: /^Далее$/i }));
    const picker = screen.getByTestId("catalog-directions");
    expect(picker.getAttribute("data-services")).toBe("tiles");
    expect(picker.getAttribute("data-products")).toBe("doors");
    expect(picker.getAttribute("data-services")).not.toContain("electrician");
  });

  it("store org without branches shows branch address on catalog step 1", async () => {
    mockSearchParams = new URLSearchParams("section=catalog");
    render(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={{
          ...initial,
          catalogPublication: {
            catalogEntity: "organization",
            isLivePublic: false,
            draftPending: false,
            published: {
              description: null,
              specializations: [],
              storeCategories: [],
              website: null,
              telegram: null,
              publicEmail: null,
              publicPhone: null,
            },
          },
          user: {
            ...initial.user,
            partnerType: "STORE",
            partnerActivities: ["STORE"],
          },
          organization: {
            id: "o1",
            name: "Shop",
            catalogStatus: "DRAFT",
            partnerType: "STORE",
            branchCount: 0,
          },
        }}
        section="catalog"
      />,
    );
    expect(screen.getByLabelText(/Адрес первого филиала/i)).toBeInTheDocument();
  });

  it("re-applies catalog prefill after saved profile refresh without full reload", async () => {
    mockSearchParams = new URLSearchParams("section=catalog");
    const workingProfile = {
      productCategoryIds: [] as string[],
      serviceSpecializationIds: ["design"],
      navigatorStageIds: ["L1-1"],
      effectiveProductCategoryIds: [] as string[],
      effectiveServiceSpecializationIds: ["design"],
      effectiveNavigatorStageIds: ["L1-1"],
      primaryDirection: null,
      partnerSearchVisible: false,
      partnerSearchOptIn: false,
      partnerSearchOptInExplicit: false,
      workingDirectionsTouched: false,
      partnerWorkMode: "ON_SITE",
      areas: [] as string[],
      partnershipContactName: null,
      partnershipContactPhone: null,
      partnershipContactEmail: null,
    };
    const specialistUser = {
      ...initial.user,
      partnerType: "MASTER",
      catalogStatus: "DRAFT",
      displayName: "Актуальное рабочее имя",
      catalogDisplayName: "Старое регистрационное имя",
      catalogDisplayNameSource: "working_profile" as const,
      catalogDraft: { navigatorStageIds: [] },
    };
    const first: ProProfileResponse = {
      ...initial,
      user: specialistUser,
      workingProfile,
    };
    const { rerender } = render(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={first}
        section="catalog"
        initialSpecialistR06Gate={{ featureEnabled: true, eligible: true, profileComplete: true }}
      />,
    );
    expect(screen.getByTestId("catalog-public-name")).toHaveTextContent("Актуальное рабочее имя");

    rerender(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={{
          ...first,
          user: {
            ...specialistUser,
            displayName: "Обновлённое рабочее имя",
            catalogDisplayNameSource: "working_profile",
          },
          workingProfile: {
            ...workingProfile,
            serviceSpecializationIds: ["finishing"],
            effectiveServiceSpecializationIds: ["finishing"],
          },
        }}
        section="catalog"
        initialSpecialistR06Gate={{ featureEnabled: true, eligible: true, profileComplete: true }}
      />,
    );
    await waitFor(() => {
      expect(screen.getByTestId("catalog-public-name")).toHaveTextContent("Обновлённое рабочее имя");
    });
  });

  it("keeps cleared staged catalog public name after profile GET refresh", async () => {
    mockSearchParams = new URLSearchParams("section=catalog");
    const workingProfile = {
      productCategoryIds: [] as string[],
      serviceSpecializationIds: ["design"],
      navigatorStageIds: ["L1-1"],
      effectiveProductCategoryIds: [] as string[],
      effectiveServiceSpecializationIds: ["design"],
      effectiveNavigatorStageIds: ["L1-1"],
      primaryDirection: null,
      partnerSearchVisible: false,
      partnerSearchOptIn: false,
      partnerSearchOptInExplicit: false,
      workingDirectionsTouched: false,
      partnerWorkMode: "ON_SITE",
      areas: [] as string[],
      partnershipContactName: null,
      partnershipContactPhone: null,
      partnershipContactEmail: null,
    };
    const specialistUser = {
      ...initial.user,
      partnerType: "MASTER",
      catalogStatus: "DRAFT",
      displayName: "Актуальное рабочее имя",
      catalogDisplayName: null,
      catalogDisplayNameSource: "staged_draft" as const,
      catalogDraftPending: true,
      catalogDraft: { catalogDisplayName: null, catalogTouched: { catalogPublicName: true } },
    };
    const first: ProProfileResponse = {
      ...initial,
      user: specialistUser,
      workingProfile,
    };
    const { rerender } = render(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={first}
        section="catalog"
        initialSpecialistR06Gate={{ featureEnabled: true, eligible: true, profileComplete: true }}
      />,
    );
    expect(screen.getByTestId("catalog-public-name")).toHaveTextContent("");

    rerender(
      <ProfileEditor
        cabinetAccess={cabinetAccess}
        initial={{
          ...first,
          user: {
            ...specialistUser,
            displayName: "Другое рабочее имя после save",
          },
        }}
        section="catalog"
        initialSpecialistR06Gate={{ featureEnabled: true, eligible: true, profileComplete: true }}
      />,
    );
    await waitFor(() => {
      expect(screen.getByTestId("catalog-public-name")).toHaveTextContent("");
    });
  });

  it("opens catalog for moderation deep link section", async () => {
    mockSearchParams = new URLSearchParams("section=moderation");
    render(<ProfileEditor cabinetAccess={cabinetAccess} initial={initial} section="catalog" moderationSection />);
    expect(screen.getByRole("tab", { name: /Каталог RemCard/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
