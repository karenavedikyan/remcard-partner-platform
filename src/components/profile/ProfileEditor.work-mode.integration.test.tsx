/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileEditor } from "./ProfileEditor";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import { ownerProfileCabinetAccess } from "@/lib/profile-cabinet-access";
import type { ProProfileResponse } from "@/lib/types";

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
  NotificationSettingsPanel: () => null,
}));
vi.mock("./ProfileBranchesSection", () => ({ ProfileBranchesSection: () => null }));
vi.mock("./ProfileTeamSection", () => ({ ProfileTeamSection: () => null }));
vi.mock("./specialist/SpecialistProfileSection", () => ({
  SpecialistProfileSection: () => null,
}));
vi.mock("./specialist/SpecialistCatalogSection", () => ({
  SpecialistCatalogSection: () => null,
}));

vi.mock("@/lib/specialist-r06/api", () => ({
  fetchSpecialistR06Status: () =>
    Promise.resolve({ featureEnabled: false, eligible: false, profileComplete: false }),
}));

vi.mock("@/lib/agent-profile/api", () => ({
  fetchAgentProfileStatus: () =>
    Promise.resolve({ featureEnabled: false, eligible: false, hasAgentActivity: false }),
}));

vi.mock("./ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => <div data-testid="catalog-directions" />,
}));

const qaTaxonomy = {
  products: [],
  services: [
    { kind: "service" as const, id: "renovation", label: "Ремонт под ключ" },
    { kind: "service" as const, id: "doors", label: "Двери" },
    { kind: "service" as const, id: "tiles", label: "Плитка" },
  ],
  stages: [{ kind: "stage" as const, id: "L1-0", label: "Диагностика" }],
};

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => qaTaxonomy),
  fetchPublicPartnerTaxonomy: vi.fn(async () => qaTaxonomy),
}));

vi.mock("@/lib/taxonomy-proposal-api", () => ({
  submitTaxonomyProposal: vi.fn().mockResolvedValue({
    ok: true,
    created: true,
    message: "ok",
    proposal: {
      id: "p1",
      kind: "SERVICE",
      status: "PENDING",
      originalName: "Монтаж перегородок",
      createdAt: "2026-01-01T00:00:00Z",
    },
  }),
}));

const cabinetAccess = ownerProfileCabinetAccess();

const masterInitial: ProProfileResponse = {
  organization: null,
  programs: [],
  workingProfile: {
    productCategoryIds: [],
    serviceSpecializationIds: [],
    navigatorStageIds: [],
    primaryDirection: null,
    effectiveProductCategoryIds: [],
    effectiveServiceSpecializationIds: [],
    effectiveNavigatorStageIds: [],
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
    specializations: [],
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

function chipInput(listTestId: string, id: string) {
  const list = screen.getByTestId(listTestId);
  const chip = list.querySelector(`[data-wm-chip="${id}"] input`);
  if (!chip) throw new Error(`chip ${id} not found`);
  return chip as HTMLInputElement;
}

async function renderMasterBasics() {
  render(
    <CookieConsentProvider>
      <ProfileEditor cabinetAccess={cabinetAccess} initial={masterInitial} section="basics" />
    </CookieConsentProvider>,
  );
  await waitFor(() => expect(screen.getByTestId("profile-wm-picker")).toBeInTheDocument());
}

describe("ProfileEditor work mode (real WorkModePicker)", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams("section=basics");
    pushMock.mockReset();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("opens separate works and shows kind list", async () => {
    const user = userEvent.setup();
    await renderMasterBasics();
    await user.click(screen.getByTestId("profile-wm-kinds"));
    expect(screen.getByTestId("profile-wm-kinds")).toBeChecked();
    expect(screen.getByTestId("profile-wm-kinds-fold")).toHaveAttribute("data-open");
    expect(screen.getByTestId("profile-wm-list")).toBeVisible();
  });

  it("keeps search when selecting a chip", async () => {
    const user = userEvent.setup();
    await renderMasterBasics();
    await user.click(screen.getByTestId("profile-wm-kinds"));
    const search = screen.getByRole("searchbox", { name: /найти вид работ/i });
    await user.type(search, "двер");
    await user.click(chipInput("profile-wm-list", "doors"));
    expect(chipInput("profile-wm-list", "doors")).toBeChecked();
    expect(screen.getByTestId("profile-wm-kinds-fold")).toHaveAttribute("data-open");
    expect(search).toHaveValue("двер");
  });

  it("combines turnkey with explicit kinds", async () => {
    const user = userEvent.setup();
    await renderMasterBasics();
    await user.click(screen.getByTestId("profile-wm-turnkey"));
    await user.click(screen.getByTestId("profile-wm-kinds"));
    await user.click(chipInput("profile-wm-list", "tiles"));
    expect(screen.getByTestId("profile-wm-turnkey")).toBeChecked();
    expect(screen.getByTestId("profile-wm-kinds")).toBeChecked();
    expect(chipInput("profile-wm-list", "tiles")).toBeChecked();
  });

  it("restores chip selection when reopening collapsed kinds section", async () => {
    const user = userEvent.setup();
    await renderMasterBasics();
    await user.click(screen.getByTestId("profile-wm-turnkey"));
    await user.click(screen.getByTestId("profile-wm-kinds"));
    await user.click(chipInput("profile-wm-list", "doors"));
    await user.click(screen.getByTestId("profile-wm-kinds"));
    expect(screen.getByTestId("profile-wm-kinds")).not.toBeChecked();
    await user.click(screen.getByTestId("profile-wm-kinds"));
    expect(chipInput("profile-wm-list", "doors")).toBeChecked();
    expect(screen.getByTestId("profile-wm-turnkey")).toBeChecked();
  });

  it("blocks save with single picker error when kinds section is open and empty", async () => {
    const user = userEvent.setup();
    await renderMasterBasics();
    await user.click(screen.getByTestId("profile-wm-kinds"));
    await user.click(screen.getByRole("button", { name: /сохранить основные данные/i }));
    expect(await screen.findByTestId("profile-wm-error")).toHaveTextContent(
      /отметьте хотя бы один вид работ/i,
    );
  });

  it("adds unknown custom work as pending chip and submits proposal in profile", async () => {
    const user = userEvent.setup();
    const { submitTaxonomyProposal } = await import("@/lib/taxonomy-proposal-api");
    await renderMasterBasics();
    await user.click(screen.getByTestId("profile-wm-kinds"));
    await user.type(
      screen.getByRole("textbox", { name: /свой вариант вида работ/i }),
      "Монтаж перегородок",
    );
    await user.click(screen.getByTestId("profile-wm-own-add"));
    expect(screen.getByTestId("profile-wm-chip-pending-badge")).toHaveTextContent(
      "на проверке",
    );
    await waitFor(() => expect(submitTaxonomyProposal).toHaveBeenCalled());
  });

  it("adds custom label and keeps it after another control click", async () => {
    const user = userEvent.setup();
    await renderMasterBasics();
    await user.click(screen.getByTestId("profile-wm-kinds"));
    await user.type(
      screen.getByRole("textbox", { name: /свой вариант вида работ/i }),
      "двери",
    );
    await user.click(screen.getByTestId("profile-wm-own-add"));
    expect(chipInput("profile-wm-list", "doors")).toBeChecked();
    await user.click(screen.getByTestId("profile-wm-turnkey"));
    await user.click(screen.getByTestId("profile-wm-turnkey"));
    expect(chipInput("profile-wm-list", "doors")).toBeChecked();
    expect(screen.getByTestId("profile-wm-kinds")).toBeChecked();
  });
});