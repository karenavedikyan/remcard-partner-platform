import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RegistrationJoinFlow } from "./RegistrationJoinFlow";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import {
  clearAllRegistrationDrafts,
  loadRegistrationDraft,
  mergeRegistrationDraftFields,
  saveRegistrationWizardState,
} from "@/lib/registration/draft";
import {
  clearPreAuthConsentSnapshot,
  createPreAuthAttemptId,
  savePreAuthConsentSnapshot,
} from "@/lib/registration/pre-auth-consent";

const navigation = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  joinSearchParams: new URLSearchParams(""),
  onJoinNavigate: null as (() => void) | null,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace, push: navigation.push, refresh: vi.fn() }),
  useSearchParams: () => navigation.joinSearchParams,
}));

const { qaPreAuthConsents } = vi.hoisted(() => ({
  qaPreAuthConsents: {
    contractVersion: "2026-11-13.pre-auth-consent.v1",
    available: true,
    requirements: [
      {
        kind: "PERSONAL_DATA",
        legalDocumentId: "qa-privacy",
        version: "2026-11-01",
        documentUrl: "/privacy",
      },
      {
        kind: "TERMS",
        legalDocumentId: "qa-terms",
        version: "2026-11-01",
        documentUrl: "/terms",
      },
      {
        kind: "PUBLIC_OFFER_PRO",
        legalDocumentId: "qa-offer",
        version: "2026-11-01",
        documentUrl: "/legal/public-offer-pro",
      },
    ],
  },
}));

vi.mock("@/lib/registration/capabilities", () => ({
  fetchRegistrationCapabilitiesClient: vi.fn().mockResolvedValue({
    contractVersion: "test",
    welcomeEnabled: true,
    agentRegistrationPathEnabled: true,
    joinRegistrationPathEnabled: true,
    legacyLoginPathEnabled: true,
    preAuthConsents: qaPreAuthConsents,
  }),
}));

vi.mock("@/components/layout/ThemeToggle", () => ({
  ThemeToggle: () => null,
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => ({ products: [], services: [], stages: [] })),
  fetchPublicPartnerTaxonomy: vi.fn(async () => ({
    products: [{ kind: "product", id: "doors", label: "Двери" }],
    services: [
      { kind: "service", id: "renovation", label: "Ремонт под ключ" },
      { kind: "service", id: "doors", label: "Двери" },
      { kind: "service", id: "install", label: "Монтаж" },
    ],
    stages: [{ kind: "stage", id: "L1-0", label: "Диагностика" }],
    path: { stages: [], blocks: [] },
  })),
}));

vi.mock("@/components/repair-path/DirectionsRepairPathField", () => ({
  DirectionsRepairPathField: ({
    onChange,
  }: {
    onChange: (change: {
      productCategoryIds: string[];
      serviceSpecializationIds: string[];
      navigatorStageIds: string[];
      ownDirections: [];
      extra: [];
    }) => void;
  }) => (
    <div data-testid="wm-path-stub">
      <button
        type="button"
        data-testid="wm-path-pick-renovation"
        onClick={() =>
          onChange({
            productCategoryIds: [],
            serviceSpecializationIds: ["renovation"],
            navigatorStageIds: ["L1-0"],
            ownDirections: [],
            extra: [],
          })
        }
      >
        renovation
      </button>
    </div>
  ),
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: (props: {
    productCategoryIds: string[];
    serviceSpecializationIds: string[];
    specialistMode?: boolean;
    businessTabbedPick?: boolean;
    onChangeProducts: (ids: string[]) => void;
    onChangeServices: (ids: string[]) => void;
  }) => (
    <div
      data-testid="mock-directions-picker"
      data-specialist={String(Boolean(props.specialistMode))}
      data-business-tabs={String(Boolean(props.businessTabbedPick))}
    >
      <button
        type="button"
        data-testid="pick-product"
        onClick={() => props.onChangeProducts(["doors"])}
      >
        Выбрать товар
      </button>
      <button
        type="button"
        data-testid="pick-service"
        onClick={() => props.onChangeServices(["install"])}
      >
        Выбрать услугу
      </button>
      <button
        type="button"
        data-testid="clear-directions"
        onClick={() => {
          props.onChangeProducts([]);
          props.onChangeServices([]);
        }}
      >
        Очистить
      </button>
      <span data-testid="picked-products">{props.productCategoryIds.join(",")}</span>
      <span data-testid="picked-services">{props.serviceSpecializationIds.join(",")}</span>
    </div>
  ),
}));

const { fetchAuthMeSafeMock, postFinishMock, persistDirectionsMock } = vi.hoisted(() => ({
  fetchAuthMeSafeMock: vi.fn(),
  postFinishMock: vi.fn(),
  persistDirectionsMock: vi.fn(),
}));

vi.mock("@/lib/auth-session", () => ({
  fetchAuthMeSafe: fetchAuthMeSafeMock,
}));

vi.mock("@/lib/registration/join-finish", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/registration/join-finish")>();
  return {
    ...actual,
    postRegistrationJoinFinish: postFinishMock,
    waitForRegistrationReady: vi.fn().mockResolvedValue({
      canAccessCabinet: true,
      needsProfileOnboarding: false,
    }),
  };
});

vi.mock("@/lib/registration/join-directions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/registration/join-directions")>();
  return {
    ...actual,
    persistRegistrationWorkingDirections: persistDirectionsMock,
  };
});

vi.mock("@/components/auth/AuthFlow", () => ({
  AuthFlow: (props: {
    returnTo?: string;
    onAuthenticated?: (userId: string) => void;
    onRegistrationBackToData?: () => void;
  }) => (
    <div data-testid="auth-flow">
      {props.onRegistrationBackToData ? (
        <button type="button" data-testid="auth-back-to-data" onClick={props.onRegistrationBackToData}>
          Вернуться к данным
        </button>
      ) : null}
      <button
        type="button"
        data-testid="auth-flow-simulate-complete"
        onClick={() => {
          props.onAuthenticated?.("qa-owner");
          if (props.returnTo) navigation.replace(props.returnTo);
        }}
      >
        Завершить вход
      </button>
    </div>
  ),
}));

function seedPreAuthAck(kind: "agent" | "specialist" | "store" | "company") {
  savePreAuthConsentSnapshot(kind, qaPreAuthConsents.requirements, createPreAuthAttemptId());
}

function JoinNavHarness() {
  const [searchEpoch, setSearchEpoch] = useState(0);
  useEffect(() => {
    navigation.onJoinNavigate = () => setSearchEpoch((value) => value + 1);
    return () => {
      navigation.onJoinNavigate = null;
    };
  }, []);
  return (
    <>
      <span data-nav-epoch={searchEpoch} hidden />
      <RegistrationJoinFlow />
    </>
  );
}

function renderJoin() {
  return render(
    <CookieConsentProvider>
      <JoinNavHarness />
    </CookieConsentProvider>,
  );
}

describe("RegistrationJoinFlow directions step", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    clearAllRegistrationDrafts();
    clearPreAuthConsentSnapshot("company");
    clearPreAuthConsentSnapshot("store");
    clearPreAuthConsentSnapshot("specialist");
    clearPreAuthConsentSnapshot("agent");
    navigation.joinSearchParams = new URLSearchParams("");
    fetchAuthMeSafeMock.mockResolvedValue({ ok: false });
    postFinishMock.mockResolvedValue(undefined);
    persistDirectionsMock.mockResolvedValue(undefined);
    const { fetchRegistrationCapabilitiesClient } = await import("@/lib/registration/capabilities");
    vi.mocked(fetchRegistrationCapabilitiesClient).mockResolvedValue({
      contractVersion: "test",
      welcomeEnabled: true,
      agentRegistrationPathEnabled: true,
      joinRegistrationPathEnabled: true,
      legacyLoginPathEnabled: true,
      preAuthConsents: qaPreAuthConsents,
    });
    navigation.replace.mockImplementation((href: string) => {
      const query = href.includes("?") ? href.split("?")[1] : "";
      navigation.joinSearchParams = new URLSearchParams(query);
      navigation.onJoinNavigate?.();
    });
  });

  it("requires at least one direction before leaving the categories step", async () => {
    const user = userEvent.setup();
    saveRegistrationWizardState({ step: "directions", kind: "company", updatedAt: Date.now() });
    mergeRegistrationDraftFields("company", { displayName: "Анна", city: "Краснодар" });
    renderJoin();
    expect(await screen.findByRole("heading", { name: /чем вы занимаетесь/i })).toBeInTheDocument();
    expect(screen.getByTestId("mock-directions-picker")).toHaveAttribute("data-business-tabs", "false");
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    expect(
      await screen.findByText(/отметьте хотя бы один товар или услугу/i),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("registration-pre-auth-consent")).toBeNull();
  });

  it("returns from confirmation to categories and restores draft selection", async () => {
    const user = userEvent.setup();
    saveRegistrationWizardState({ step: "directions", kind: "store", updatedAt: Date.now() });
    mergeRegistrationDraftFields("store", {
      displayName: "Магазин",
      city: "Сочи",
      productCategoryIds: ["doors"],
    });
    renderJoin();
    expect(await screen.findByTestId("picked-products")).toHaveTextContent("doors");
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    expect(await screen.findByTestId("registration-auth-summary")).toBeInTheDocument();
    expect(within(screen.getByTestId("registration-auth-summary")).getByText("Категории")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /вернуться к данным/i }));
    expect(await screen.findByRole("heading", { name: /чем вы занимаетесь/i })).toBeInTheDocument();
    expect(screen.getByTestId("picked-products")).toHaveTextContent("doors");
    expect(loadRegistrationDraft("store")?.fields.productCategoryIds).toEqual(["doors"]);
  });

  it("persists specialist repair-path selection across wizard restore", async () => {
    const user = userEvent.setup();
    saveRegistrationWizardState({ step: "directions", kind: "specialist", updatedAt: Date.now() });
    mergeRegistrationDraftFields("specialist", { displayName: "Алексей", city: "Казань" });
    renderJoin();
    await screen.findByTestId("wm-path-stub");
    await user.click(screen.getByTestId("wm-path-pick-renovation"));
    expect(loadRegistrationDraft("specialist")?.fields.serviceSpecializationIds).toEqual([
      "renovation",
    ]);
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    seedPreAuthAck("specialist");
    saveRegistrationWizardState({ step: "directions", kind: "specialist", updatedAt: Date.now() });
    mergeRegistrationDraftFields("specialist", { serviceSpecializationIds: ["renovation"] });
    renderJoin();
    expect(await screen.findByTestId("wm-path-stub")).toBeInTheDocument();
  });

  it("keeps agent flow without categories step and with four progress stages", async () => {
    const user = userEvent.setup();
    saveRegistrationWizardState({ step: "city", kind: "agent", updatedAt: Date.now() });
    mergeRegistrationDraftFields("agent", { displayName: "Агент" });
    renderJoin();
    await user.type(await screen.findByRole("textbox", { name: /город/i }), "Москва");
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    expect(await screen.findByTestId("registration-pre-auth-consent")).toBeInTheDocument();
    expect(screen.queryByTestId("registration-directions-picker")).toBeNull();
    expect(screen.queryByTestId("registration-auth-summary")).toBeNull();
    const progress = screen.getByLabelText("Этапы регистрации");
    expect(within(progress).queryByText("Категории")).toBeNull();
    expect(within(progress).getAllByRole("listitem")).toHaveLength(4);
  });

  it("does not show categories step for employee invite path", async () => {
    const user = userEvent.setup();
    renderJoin();
    await waitFor(() => expect(screen.getByTestId("registration-types-grid")).toBeInTheDocument());
    await user.click(screen.getByRole("radio", { name: /сотрудник/i }));
    await user.click(screen.getByRole("button", { name: /продолжить/i }));
    await waitFor(() => {
      expect(navigation.push).toHaveBeenCalled();
    });
    expect(String(navigation.push.mock.calls[0]?.[0])).toMatch(/role=employee/);
    expect(screen.queryByRole("heading", { name: /чем вы занимаетесь/i })).toBeNull();
  });

  it("saves directions after successful join finish for company", async () => {
    saveRegistrationWizardState({ step: "auth", kind: "company", updatedAt: Date.now() });
    mergeRegistrationDraftFields("company", {
      displayName: "Анна",
      city: "Краснодар",
      productCategoryIds: ["doors"],
      serviceSpecializationIds: ["install"],
    });
    seedPreAuthAck("company");
    fetchAuthMeSafeMock.mockResolvedValue({
      ok: true,
      data: { user: { id: "qa-owner" } },
    });
    navigation.joinSearchParams = new URLSearchParams("phase=finish&role=company");
    renderJoin();
    await waitFor(() => {
      expect(postFinishMock).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(persistDirectionsMock).toHaveBeenCalledWith({
        productCategoryIds: ["doors"],
        serviceSpecializationIds: ["install"],
        navigatorStageIds: undefined,
        ownDirections: [],
      });
    });
  });

  it("shows soft error and profile CTA when directions persist fails after finish", async () => {
    persistDirectionsMock.mockRejectedValueOnce(new Error("fail"));
    saveRegistrationWizardState({ step: "auth", kind: "company", updatedAt: Date.now() });
    mergeRegistrationDraftFields("company", {
      displayName: "Анна",
      city: "Краснодар",
      productCategoryIds: ["doors"],
    });
    seedPreAuthAck("company");
    fetchAuthMeSafeMock.mockResolvedValue({
      ok: true,
      data: { user: { id: "qa-owner" } },
    });
    navigation.joinSearchParams = new URLSearchParams("phase=finish&role=company");
    renderJoin();
    expect(await screen.findByTestId("registration-directions-save-error")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /открыть профиль/i })).toHaveAttribute("href", "/profile");
    expect(postFinishMock).toHaveBeenCalled();
  });
});
