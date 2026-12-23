import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import HomePage from "./page";
import { getSessionUser } from "@/lib/session";
import { fetchRemcardUpstream } from "@/lib/remcard-server";
import { fetchRegistrationCapabilitiesServer } from "@/lib/registration/capabilities-server";
import { fetchCabinetPresentationServer } from "@/lib/cabinet-presentation/server";
import { resolveCabinetPresentation } from "@/lib/cabinet-presentation/resolve";
import { CABINET_VARIANTS } from "@/lib/cabinet-variants";
import type { CabinetPresentationSnapshot } from "@/lib/cabinet-presentation/types";
import type { CabinetUiPreferencesResponse } from "@/lib/cabinet-ui-preferences-types";
import type { AuthUser } from "@/lib/types";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";

const redirect = vi.hoisted(() =>
  vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
);

let shellPresentation: CabinetPresentationSnapshot | null = null;

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/session", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/lib/remcard-server", () => ({ fetchRemcardUpstream: vi.fn() }));
vi.mock("@/lib/registration/capabilities-server", () => ({
  fetchRegistrationCapabilitiesServer: vi.fn(),
}));
vi.mock("@/lib/cabinet-presentation/server", () => ({
  fetchCabinetPresentationServer: vi.fn(),
}));
vi.mock("@/components/auth/SessionGate", () => ({ SessionGate: () => null }));
vi.mock("@/components/registration/PartnerWelcome", () => ({ PartnerWelcome: () => null }));
vi.mock("@/components/home/HomeDashboard", () => ({
  HomeDashboard: () => <div data-testid="legacy-home-dashboard" />,
}));
vi.mock("@/components/ui/PageHeading", () => ({
  PageHeading: ({ title }: { title: string }) => <h1 data-testid="page-heading">{title}</h1>,
}));
vi.mock("@/components/layout/CabinetShell", () => ({
  CabinetShell: ({ children }: { children: ReactNode }) =>
    shellPresentation ? (
      <CabinetPresentationProvider value={shellPresentation}>{children}</CabinetPresentationProvider>
    ) : (
      <>{children}</>
    ),
}));
vi.mock("@/lib/specialist-r06/serverGate", () => ({
  fetchSpecialistR06GateServer: async () => ({ featureEnabled: true, eligible: true }),
}));
vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn(),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(message: string, status = 500) {
      super(message);
      this.status = status;
    }
  },
}));
vi.mock("@/lib/partner-orders/api", () => ({
  fetchPartnerOrders: vi.fn(async () => ({ items: [] })),
  patchPartnerOrder: vi.fn(),
}));

const { remcardFetch } = await import("@/lib/api-client");

const readyCabinet = {
  nextStep: "ready",
  missingConsents: [],
  needsProfileOnboarding: false,
  canAccessCabinet: true,
  isEmployee: false,
  isAdmin: false,
  needsProfileCompletion: false,
  catalogStatus: "DRAFT",
};

const inactivePrefs: CabinetUiPreferencesResponse = {
  contractVersion: "2026-10-14.r01",
  pilotEnabled: false,
  pilotActive: false,
  contextKey: null,
  version: 0,
  theme: null,
  mobileNavKeys: null,
  permittedKeys: null,
  defaultMobileNavKeys: null,
};

const masterUser = {
  id: "master-1",
  displayName: "Мастер",
  role: "PRO",
  partnerType: "MASTER",
  partnerActivities: ["MASTER"],
  staffRole: null,
  isBlocked: false,
} satisfies AuthUser;

const storeUser = {
  id: "store-1",
  displayName: "Магазин",
  role: "PRO",
  partnerType: "STORE",
  partnerActivities: ["STORE"],
  staffRole: null,
  isBlocked: false,
} satisfies AuthUser;

function presentationWithVariant(
  user: AuthUser,
  variantId: keyof typeof CABINET_VARIANTS,
): CabinetPresentationSnapshot {
  return {
    ...resolveCabinetPresentation({
      user,
      proContext: null,
      contextReady: true,
      contextHttpStatus: 200,
    }),
    cabinetVariant: CABINET_VARIANTS[variantId],
  };
}

describe("HomePage partner-order variant empty home", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    shellPresentation = null;
    vi.mocked(fetchRegistrationCapabilitiesServer).mockResolvedValue({
      welcomeEnabled: false,
      agentRegistrationPathEnabled: false,
    } as Awaited<ReturnType<typeof fetchRegistrationCapabilitiesServer>>);
    vi.mocked(fetchRemcardUpstream).mockImplementation(async (path: string) => {
      if (path === "/api/account/cabinet-readiness") return { ok: true, data: readyCabinet };
      if (path === "/api/pro/cabinet-ui-preferences") return { ok: true, data: inactivePrefs };
      if (path === "/api/partnership/list") return { ok: true, data: { partnerships: [] } };
      throw new Error(`unexpected upstream ${path}`);
    });
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (path === "/api/pro/wallet/balance") {
        return { role: "MASTER", totalRub: 0, paidRub: 0, pendingRub: 0, count: 0 };
      }
      if (path === "/api/store/certificate") return { certificates: [] };
      if (path === "/api/partnership/list") return { partnerships: [] };
      if (path === "/api/business-home/metrics") {
        return {
          activeProjects: { state: "ok", value: 0 },
          catalogPositions: { state: "ok", value: 0 },
          appeals: [],
          appealsListComplete: true,
          materialRequestsNewCount: null,
        };
      }
      throw new Error(`unexpected remcardFetch ${path}`);
    });
  });

  it("С-2: без «Ваш кабинет», пустая главная с текстами прототипа", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(masterUser);
    const presentation = presentationWithVariant(masterUser, "c2");
    shellPresentation = presentation;
    vi.mocked(fetchCabinetPresentationServer).mockResolvedValue({ presentation });

    render(await HomePage({}));

    expect(screen.queryByTestId("page-heading")).not.toBeInTheDocument();
    expect(screen.queryByText("Ваш кабинет")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("С чего начать")).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: "Добавьте первый заказ" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Заказ — это клиент, адрес и дата. Остальное допишете позже: замер, расчёт, оплату.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Добавьте заказ")).toBeInTheDocument();
    expect(
      screen.getByText("Он появится в календаре, а накануне вы увидите его на главной."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("cabinet-variant-home-main")).toBeInTheDocument();
  });

  it("М-3: без «Ваш кабинет», пустая главная службы сервиса", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(storeUser);
    const presentation = presentationWithVariant(storeUser, "m3");
    shellPresentation = presentation;
    vi.mocked(fetchCabinetPresentationServer).mockResolvedValue({ presentation });

    render(await HomePage({}));

    expect(screen.queryByTestId("page-heading")).not.toBeInTheDocument();
    expect(screen.queryByText("Ваш кабинет")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Настройте службу сервиса" })).toBeInTheDocument();
    });
    expect(
      screen.getByText(
        "Три шага, и заказы на установку можно вести здесь: от расчёта до оплаты исполнителю.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Впишите цены на услуги")).toBeInTheDocument();
    expect(screen.getByTestId("cabinet-home-empty-new")).toHaveTextContent("Добавить заказ");
    expect(screen.getByTestId("cabinet-variant-home-main")).toBeInTheDocument();
  });
});