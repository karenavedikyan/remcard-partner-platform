import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileOverviewSection } from "./ProfileOverviewSection";
import { ProfileCabinetAccessProvider } from "./ProfileCabinetAccessContext";
import {
  deriveProfileCabinetAccess,
  ownerProfileCabinetAccess,
} from "@/lib/profile-cabinet-access";
import type { ProProfileResponse } from "@/lib/types";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { EMPLOYEES_OVERVIEW_FIXTURE } from "@/lib/employees-overview-types";

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => null),
}));

vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn(),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
}));

const storeProfile: ProProfileResponse = {
  organization: {
    id: "o1",
    name: "Shop",
    catalogStatus: "DRAFT",
    partnerType: "STORE",
    branchCount: 99,
  },
  programs: [],
  user: {
    id: "u1",
    publicId: "RC1",
    displayName: "Rep",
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
};

function renderOverview(
  profile: ProProfileResponse = storeProfile,
  access = ownerProfileCabinetAccess(),
) {
  return render(
    <ProfileCabinetAccessProvider value={access}>
      <ProfileOverviewSection profile={profile} onNavigateSection={() => {}} />
    </ProfileCabinetAccessProvider>,
  );
}

describe("ProfileOverviewSection counters", () => {
  beforeEach(() => {
    vi.mocked(remcardFetch).mockReset();
  });

  it("does not fetch employees-overview for CLIENT team member", async () => {
    const access = deriveProfileCabinetAccess({
      profile: { ...storeProfile, user: { ...storeProfile.user, role: "CLIENT" } },
      proContext: {
        role: "ORG_TEAM_MEMBER",
        organization: { id: "o1", name: "Shop" },
        branches: [],
        teamCapabilities: {
          canOpenTeamSection: false,
          canFetchEmployeesOverview: false,
          canManageEmployeesByBranchId: {},
        },
      },
      contextReady: true,
    });
    renderOverview(storeProfile, access);
    await waitFor(() => {
      expect(vi.mocked(remcardFetch)).not.toHaveBeenCalledWith(
        expect.stringContaining("employees-overview"),
        expect.anything(),
      );
    });
  });

  it("does not show org branchCount after overview 403", async () => {
    vi.mocked(remcardFetch).mockRejectedValue(new RemcardApiError(403, "Forbidden"));
    renderOverview();
    await waitFor(() => {
      expect(screen.queryByText("99")).not.toBeInTheDocument();
    });
    expect(screen.getByText(/недоступна для вашей роли/i)).toBeInTheDocument();
  });

  it("shows scoped branch count from overview for manager", async () => {
    vi.mocked(remcardFetch).mockResolvedValue({
      ...EMPLOYEES_OVERVIEW_FIXTURE,
      myRole: "MANAGER",
      branches: [EMPLOYEES_OVERVIEW_FIXTURE.branches[0]],
    });
    renderOverview();
    const branchBtn = await screen.findByRole("button", { name: /Филиалы/i });
    expect(within(branchBtn).getByText("1")).toBeInTheDocument();
    expect(screen.queryByText("99")).not.toBeInTheDocument();
  });

  it("SOLO employees 500 shows retry, not zero", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.includes("employees-overview")) {
        return {
          ...EMPLOYEES_OVERVIEW_FIXTURE,
          myRole: "SOLO_PARTNER",
          summary: {
            totalEmployees: 0,
            byRole: { MANAGER: 0, SELLER: 0, VIEWER: 0 },
            pendingInvites: 0,
          },
        };
      }
      throw new RemcardApiError(500, "Server error");
    });
    renderOverview();
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(screen.queryByText(/^0$/)).not.toBeInTheDocument();
    const ui = userEvent.setup();
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.includes("employees-overview")) {
        return {
          ...EMPLOYEES_OVERVIEW_FIXTURE,
          myRole: "SOLO_PARTNER",
          summary: {
            totalEmployees: 0,
            byRole: { MANAGER: 0, SELLER: 0, VIEWER: 0 },
            pendingInvites: 0,
          },
        };
      }
      return { employees: [{ id: "e1" }] };
    });
    const retryButtons = screen.getAllByRole("button", { name: /Повторить/i });
    await ui.click(retryButtons[retryButtons.length - 1]!);
    const teamBtn = await screen.findByRole("button", { name: /Сотрудники/i });
    expect(within(teamBtn).getByText("1")).toBeInTheDocument();
  });
});

describe("ProfileOverviewSection fill-profile entry (M5.1)", () => {
  beforeEach(() => {
    vi.mocked(remcardFetch).mockReset();
    vi.mocked(remcardFetch).mockRejectedValue(new Error("no network in this test"));
  });

  it("shows «Заполните профиль» + a button into the wizard when directions are missing", async () => {
    const onFillProfile = vi.fn();
    const empty: ProProfileResponse = {
      ...storeProfile,
      user: { ...storeProfile.user, storeCategories: [] },
    };
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileOverviewSection
          profile={empty}
          onNavigateSection={() => {}}
          onFillProfile={onFillProfile}
        />
      </ProfileCabinetAccessProvider>,
    );
    expect(screen.getByText("Заполните профиль")).toBeInTheDocument();
    expect(screen.queryByText("Готов к работе")).toBeNull();
    await userEvent.click(screen.getByTestId("overview-fill-profile"));
    expect(onFillProfile).toHaveBeenCalledTimes(1);
  });

  it("keeps «Изменить» for a ready profile", () => {
    renderOverview();
    expect(screen.getByText("Готов к работе")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Изменить" })).toBeInTheDocument();
    expect(screen.queryByTestId("overview-fill-profile")).toBeNull();
  });
});
