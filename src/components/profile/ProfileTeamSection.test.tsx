import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileTeamSection } from "./ProfileTeamSection";
import { ProfileCabinetAccessProvider } from "./ProfileCabinetAccessContext";
import {
  deriveProfileCabinetAccess,
  ownerProfileCabinetAccess,
} from "@/lib/profile-cabinet-access";
import { DEV_FIXTURE_EMPLOYEES_OVERVIEW } from "@/lib/dev-profile-fixture-overview";
import type { ProProfileResponse } from "@/lib/types";
import { remcardFetch } from "@/lib/api-client";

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

vi.mock("./ProfileTeamInviteWizard", () => ({
  ProfileTeamInviteWizard: () => null,
}));

const storeProfile: ProProfileResponse = {
  organization: {
    id: "o1",
    name: "Shop",
    catalogStatus: "DRAFT",
    partnerType: "STORE",
    branchCount: 1,
  },
  programs: [],
  user: {
    id: "u1",
    publicId: "RC1",
    displayName: "Rep",
    city: "City",
    specializations: [],
    role: "CLIENT",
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

describe("ProfileTeamSection access gates", () => {
  beforeEach(() => {
    vi.mocked(remcardFetch).mockReset();
  });

  it("shows access restriction without calling employees-overview", async () => {
    const access = deriveProfileCabinetAccess({
      profile: storeProfile,
      proContext: {
        role: "ORG_TEAM_MEMBER",
        organization: { id: "o1", name: "Shop" },
        branches: [{ id: "b1", name: "A", city: "C" }],
        teamCapabilities: {
          canOpenTeamSection: false,
          canFetchEmployeesOverview: false,
          canManageEmployeesByBranchId: {},
        },
      },
      contextReady: true,
    });
    render(
      <ProfileCabinetAccessProvider value={access}>
        <ProfileTeamSection />
      </ProfileCabinetAccessProvider>,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/Сотрудники/i);
    await waitFor(() => {
      expect(vi.mocked(remcardFetch)).not.toHaveBeenCalled();
    });
  });

  it("loads overview for org owner", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.startsWith("/api/pro/organization/employees-overview")) {
        return {
          organization: { id: "o1", name: "Shop" },
          myRole: "ORG_OWNER",
          myBranchIds: [],
          summary: {
            totalEmployees: 0,
            byRole: { MANAGER: 0, SELLER: 0, VIEWER: 0 },
            pendingInvites: 0,
          },
          branches: [],
          viewer: { userId: "u1", isOrgOwner: true, canManageEmployeesByBranchId: {} },
        };
      }
      return { invites: [] };
    });
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileTeamSection />
      </ProfileCabinetAccessProvider>,
    );
    await waitFor(() => {
      expect(vi.mocked(remcardFetch)).toHaveBeenCalledWith(
        "/api/pro/organization/employees-overview",
      );
    });
    expect(await screen.findByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Пригласите команду" })).toBeInTheDocument();
    expect(screen.queryByTestId("team-stats")).not.toBeInTheDocument();
    expect(screen.queryByTestId("team-view-people")).not.toBeInTheDocument();
    expect(screen.queryByTestId("es-show-demo")).not.toBeInTheDocument();
  });

  it("AB-07: org owner sees direct (branchless) employees with editable rights; save sends role + permissions", async () => {
    const user = userEvent.setup();
    vi.mocked(remcardFetch).mockImplementation(async (path: string, init?: unknown) => {
      if (path.startsWith("/api/pro/organization/employees-overview")) {
        return {
          organization: { id: "o1", name: "Shop" },
          myRole: "ORG_OWNER",
          myBranchIds: [],
          summary: { totalEmployees: 0, byRole: { MANAGER: 0, SELLER: 0, VIEWER: 0 }, pendingInvites: 0 },
          branches: [],
          viewer: { userId: "u1", isOrgOwner: true, canManageEmployeesByBranchId: {} },
        };
      }
      if (path === "/api/pro/employees") {
        return {
          employees: [
            {
              id: "pe-9",
              role: "MANAGER",
              status: "ACTIVE",
              position: null,
              permissions: { canManageCertificates: false },
              user: { id: "u9", displayName: "Прямой сотрудник", publicId: "RC-9" },
            },
          ],
        };
      }
      void init;
      return { invites: [] };
    });
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileTeamSection />
      </ProfileCabinetAccessProvider>,
    );
    const block = await screen.findByTestId("team-owner-direct-employees");
    expect(vi.mocked(remcardFetch)).toHaveBeenCalledWith("/api/pro/employees");
    await user.click(within(block).getByRole("button", { name: /Прямой сотрудник/ }));
    await user.click(screen.getByTestId("staff-right-scan"));
    await user.click(screen.getByRole("button", { name: "Сохранить роль и права" }));
    await waitFor(() => {
      const call = vi.mocked(remcardFetch).mock.calls.find(([p]) => p === "/api/pro/employees/pe-9");
      expect(call).toBeTruthy();
      const body = (call![1] as { body: Record<string, unknown> }).body;
      expect(body.role).toBe("MANAGER");
      expect(body.permissions).toMatchObject({ canManageCertificates: true });
    });
  });

  it("AB-14: head-office members without Branch show their saved rights, and the people counter is the unique visible list", async () => {
    const member = (userId: string, name: string) => ({
      userId,
      displayName: name,
      publicId: `RC-${userId}`,
      photoUrl: null,
      lastActiveAt: null,
      fullName: name,
      position: null,
      membershipKind: "HEAD_OFFICE" as const,
      orgMemberStatus: "ACTIVE",
      branchAccess: [],
    });
    const seller = { canManageCertificates: true, canActivateCertificates: true, canManageLeads: true, canViewOwnOperations: true };
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.startsWith("/api/pro/organization/employees-overview")) {
        return {
          organization: { id: "o1", name: "Shop" },
          myRole: "ORG_OWNER",
          myBranchIds: [],
          summary: { totalEmployees: 1, uniqueEmployees: 1, byRole: { MANAGER: 1, SELLER: 0, VIEWER: 0 }, pendingInvites: 0 },
          team: [member("u-office", "Офис Один"), member("u-viewer", "Офис Наблюдатель"), member("u-none", "Офис Без прав"), member("u-pay", "Офис Касса")],
          headOfficeRights: {
            "u-office": { role: "MANAGER", permissions: seller },
            "u-viewer": { role: "VIEWER", permissions: { canViewWallet: true, canViewOwnOperations: true } },
            "u-none": { role: null, permissions: null },
            "u-pay": { role: "MANAGER", permissions: { ...seller, canPayBonusCash: true } },
          },
          branches: [],
          viewer: { userId: "u1", isOrgOwner: true, canManageEmployeesByBranchId: {} },
        };
      }
      if (path === "/api/pro/employees") {
        return {
          employees: [
            { id: "pe-1", role: "MANAGER", status: "ACTIVE", position: null, permissions: null, user: { id: "u-direct", displayName: "Прямой", publicId: "RC-D" } },
            { id: "pe-2", role: "SELLER", status: "ACTIVE", position: null, permissions: null, user: { id: "u-office", displayName: "Офис Один", publicId: "RC-u-office" } },
          ],
        };
      }
      return { invites: [] };
    });
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileTeamSection />
      </ProfileCabinetAccessProvider>,
    );
    const stats = await screen.findByTestId("team-stats");
    // 4 head-office + 1 direct; u-office appears in both lists and is counted once
    expect(within(stats).getByText("сотрудников").previousElementSibling).toHaveTextContent("5");

    const office = screen.getByTestId("person-u-office");
    expect(office).toHaveTextContent("Продажа и начисление бонуса · без выплат");
    expect(office).not.toHaveTextContent("0 разрешений");
    expect(screen.getByTestId("person-u-pay")).toHaveTextContent("Выплаты партнёрам разрешены");
    const viewer = screen.getByTestId("person-u-viewer");
    expect(viewer).toHaveTextContent("Без оформления продаж · без выплат");
    expect(viewer).not.toHaveTextContent("Продажа");
    const none = screen.getByTestId("person-u-none");
    expect(none).toHaveTextContent("0 разрешений");
    expect(none).toHaveTextContent("Без оформления продаж · без выплат");
  });

  it("SOLO partner without businessPartnerType: employee matrix hides orders, shows quotes", async () => {
    const user = userEvent.setup();
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.startsWith("/api/pro/organization/employees-overview")) {
        return {
          organization: null,
          myRole: "SOLO_PARTNER",
          myBranchIds: [],
          summary: {
            totalEmployees: 0,
            uniqueEmployees: 0,
            byRole: { MANAGER: 0, SELLER: 0, VIEWER: 0 },
            pendingInvites: 0,
          },
          team: [],
          branches: [],
          viewer: {
            userId: "u1",
            isOrgOwner: false,
            canManageEmployeesByBranchId: {},
            canManageSoloPartnerEmployees: true,
          },
        };
      }
      if (path === "/api/pro/employees") {
        return {
          employees: [
            {
              id: "pe-1",
              role: "SELLER",
              status: "ACTIVE",
              position: null,
              permissions: null,
              user: {
                id: "solo-1",
                displayName: "Мастерский сотрудник",
                publicId: "RC-1",
              },
            },
          ],
        };
      }
      return { invites: [] };
    });
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileTeamSection />
      </ProfileCabinetAccessProvider>,
    );
    await user.click(await screen.findByRole("button", { name: /Мастерский сотрудник/ }));
    expect(screen.queryByTestId("staff-right-orders")).not.toBeInTheDocument();
    expect(screen.getByTestId("staff-right-quotes")).toBeInTheDocument();
  });

  it("AB-14: SOLO partner with five listed employees shows 5 people, not the empty branch roster", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.startsWith("/api/pro/organization/employees-overview")) {
        return {
          organization: null,
          myRole: "SOLO_PARTNER",
          myBranchIds: [],
          summary: { totalEmployees: 0, uniqueEmployees: 0, byRole: { MANAGER: 0, SELLER: 0, VIEWER: 0 }, pendingInvites: 0 },
          team: [],
          branches: [],
          viewer: { userId: "u1", isOrgOwner: false, canManageEmployeesByBranchId: {}, canManageSoloPartnerEmployees: true },
        };
      }
      if (path === "/api/pro/employees") {
        return {
          employees: [1, 2, 3, 4, 5].map((n) => ({
            id: `pe-${n}`, role: "SELLER", status: "ACTIVE", position: null, permissions: null,
            user: { id: `solo-${n}`, displayName: `Сотрудник ${n}`, publicId: `RC-${n}` },
          })),
        };
      }
      return { invites: [] };
    });
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileTeamSection />
      </ProfileCabinetAccessProvider>,
    );
    const stats = await screen.findByTestId("team-stats");
    expect(within(stats).getByText("сотрудников").previousElementSibling).toHaveTextContent("5");
    expect(await screen.findAllByText(/Сотрудник \d/)).toHaveLength(5);
  });

  it("keeps management UI when search filters to zero matches", async () => {
    const user = userEvent.setup();
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.startsWith("/api/pro/organization/employees-overview")) {
        return {
          organization: { id: "o1", name: "Shop" },
          myRole: "ORG_OWNER",
          myBranchIds: ["b1"],
          summary: {
            totalEmployees: 1,
            byRole: { MANAGER: 0, SELLER: 1, VIEWER: 0 },
            pendingInvites: 0,
          },
          team: [
            {
              userId: "u2",
              displayName: "Мария",
              publicId: "RC-M",
              photoUrl: null,
              lastActiveAt: null,
              fullName: "Мария Иванова",
              position: "Продавец",
              membershipKind: "BRANCH_STAFF",
              orgMemberStatus: null,
              branchAccess: [],
            },
          ],
          branches: [],
          viewer: { userId: "u1", isOrgOwner: true, canManageEmployeesByBranchId: {} },
        };
      }
      return { invites: [] };
    });
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileTeamSection />
      </ProfileCabinetAccessProvider>,
    );
    await screen.findByTestId("team-stats");
    await user.type(screen.getByLabelText(/Поиск по имени или должности/i), "zzz-no-match");
    expect(await screen.findByText("Сотрудники не найдены")).toBeInTheDocument();
    expect(screen.queryByTestId("empty-state")).not.toBeInTheDocument();
  });

  it("keeps roster visible when invites GET fails with 500", async () => {
    const { RemcardApiError } = await import("@/lib/api-client");
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path.startsWith("/api/pro/organization/employees-overview")) {
        return {
          organization: { id: "o1", name: "Shop" },
          myRole: "ORG_OWNER",
          myBranchIds: ["b1"],
          summary: {
            totalEmployees: 2,
            byRole: { MANAGER: 0, SELLER: 2, VIEWER: 0 },
            pendingInvites: 0,
          },
          branches: [
            {
              id: "b1",
              name: "A",
              city: "C",
              employees: [],
              pendingInvites: [],
            },
          ],
          viewer: {
            userId: "u1",
            isOrgOwner: true,
            canManageEmployeesByBranchId: { b1: true },
          },
        };
      }
      if (path.startsWith("/api/pro/invites")) {
        throw new RemcardApiError(500, "Invites unavailable");
      }
      return { invites: [] };
    });
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileTeamSection />
      </ProfileCabinetAccessProvider>,
    );
    expect(await screen.findByTestId("team-section-root")).toBeInTheDocument();
    expect(await screen.findByText(/Invites unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Список сотрудников ниже доступен/i)).toBeInTheDocument();
  });
});

describe("ProfileTeamSection prototype layout (fixture)", () => {
  it("renders stats, views, search by position, and unified invites", async () => {
    const user = userEvent.setup();
    render(
      <ProfileCabinetAccessProvider value={ownerProfileCabinetAccess()}>
        <ProfileTeamSection fixtureOverview={DEV_FIXTURE_EMPLOYEES_OVERVIEW} />
      </ProfileCabinetAccessProvider>,
    );

    expect(await screen.findByRole("heading", { name: "Команда и доступы" })).toBeInTheDocument();
    expect(screen.getByTestId("team-stats")).toHaveTextContent("5");
    expect(screen.getByTestId("team-stats")).toHaveTextContent("3");
    expect(screen.getByTestId("team-stats")).toHaveTextContent("2");

    await user.click(screen.getByTestId("team-view-locations"));
    expect(screen.getByRole("heading", { name: "Головной офис" })).toBeInTheDocument();

    await user.click(screen.getByTestId("team-view-people"));
    await user.type(screen.getByLabelText(/Поиск по имени или должности/i), "выплат");
    expect(screen.getByText("Ирина Морозова")).toBeInTheDocument();
    expect(screen.queryByText("Мария Иванова")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("team-view-invites"));
    expect(screen.getAllByText(/Ожидает принятия/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Алексей Кузнецов/i)).toBeInTheDocument();

    await user.click(screen.getByTestId("team-permissions-help"));
    expect(screen.getByRole("dialog", { name: /Должности, права и выплаты/i })).toBeInTheDocument();
    expect(screen.getByTestId("team-bonus-illustration")).toBeInTheDocument();
    expect(screen.getByTestId("team-copy-invite-inv-org-1")).toBeInTheDocument();
  });
});
