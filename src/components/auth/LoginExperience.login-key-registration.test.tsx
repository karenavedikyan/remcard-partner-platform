import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import { LoginExperience } from "./LoginExperience";
import {
  clearAllRegistrationDrafts,
  saveRegistrationDraft,
  saveRegistrationWizardState,
} from "@/lib/registration/draft";
import {
  clearPreAuthConsentSnapshot,
  createPreAuthAttemptId,
  savePreAuthConsentSnapshot,
} from "@/lib/registration/pre-auth-consent";

const { qaPreAuthConsents, authFlowProps } = vi.hoisted(() => ({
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
  authFlowProps: {
    current: null as null | {
      registrationAgentJoin?: boolean;
      registrationJoinRestart?: boolean;
      returnTo?: string | null;
      registrationJoinKind?: string | null;
      loginKey?: string | null;
    },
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

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("./AuthFlow", () => ({
  AuthFlow: (props: {
    registrationAgentJoin?: boolean;
    registrationJoinRestart?: boolean;
    returnTo?: string | null;
    registrationJoinKind?: string | null;
    loginKey?: string | null;
  }) => {
    authFlowProps.current = props;
    return (
      <div
        data-testid="auth-flow"
        data-registration-join={String(Boolean(props.registrationAgentJoin))}
        data-join-restart={String(Boolean(props.registrationJoinRestart))}
        data-return-to={props.returnTo ?? ""}
        data-join-kind={props.registrationJoinKind ?? ""}
        data-login-key={props.loginKey ?? ""}
      />
    );
  },
}));

vi.mock("@/lib/prof-admin-api", () => ({
  fetchProfAdminCapabilities: vi.fn().mockResolvedValue({
    adminPasswordLogin: false,
    adminTestUsers: false,
  }),
  adminPasswordLogin: vi.fn(),
}));

function renderLogin(props: {
  loginKey?: string | null;
  registrationAgentJoin?: boolean;
  returnTo?: string | null;
}) {
  return render(
    <CookieConsentProvider>
      <LoginExperience
        loginKey={props.loginKey}
        registrationAgentJoin={props.registrationAgentJoin}
        returnTo={props.returnTo}
      />
    </CookieConsentProvider>,
  );
}

describe("LoginExperience loginKey registration continuation", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    clearAllRegistrationDrafts();
    clearPreAuthConsentSnapshot("agent");
    clearPreAuthConsentSnapshot("company");
    authFlowProps.current = null;
  });

  it("routes loginKey with complete draft to join finish instead of OnboardingForm", async () => {
    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });
    savePreAuthConsentSnapshot("agent", qaPreAuthConsents.requirements, createPreAuthAttemptId());

    renderLogin({ loginKey: "AbCdEfGhIjKlMnOpQrStUvWx" });

    const flow = await screen.findByTestId("auth-flow");
    expect(flow).toHaveAttribute("data-registration-join", "true");
    expect(flow).toHaveAttribute("data-join-restart", "false");
    expect(flow.getAttribute("data-return-to")).toContain("phase=finish");
    expect(flow.getAttribute("data-return-to")).toContain("role=agent");
    expect(flow).toHaveAttribute("data-join-kind", "agent");
    expect(flow).toHaveAttribute("data-login-key", "AbCdEfGhIjKlMnOpQrStUvWx");
    expect(screen.queryByTestId("registration-pre-auth-consent")).toBeNull();
  });

  it("routes loginKey without draft to /join wizard restart, not OnboardingForm", async () => {
    renderLogin({ loginKey: "AbCdEfGhIjKlMnOpQrStUvWx" });

    const flow = await screen.findByTestId("auth-flow");
    expect(flow).toHaveAttribute("data-registration-join", "false");
    expect(flow).toHaveAttribute("data-join-restart", "true");
    expect(flow).toHaveAttribute("data-return-to", "/join");
    expect(flow).toHaveAttribute("data-join-kind", "");
    expect(screen.queryByTestId("login-registration-missing-kind")).toBeNull();
  });

  it("does not re-ask local consents when snapshot versions still match", async () => {
    saveRegistrationWizardState({ step: "auth", kind: "company", updatedAt: Date.now() });
    saveRegistrationDraft("company", { displayName: "Анна", city: "Краснодар" });
    savePreAuthConsentSnapshot("company", qaPreAuthConsents.requirements, createPreAuthAttemptId());

    renderLogin({ loginKey: "AbCdEfGhIjKlMnOpQrStUvWx" });

    await screen.findByTestId("auth-flow");
    expect(screen.queryByTestId("registration-pre-auth-consent")).toBeNull();
    expect(authFlowProps.current?.registrationJoinKind).toBe("company");
  });

  it("keeps /join role when draft is incomplete instead of onboarding", async () => {
    saveRegistrationWizardState({ step: "city", kind: "store", updatedAt: Date.now() });
    saveRegistrationDraft("store", { city: "Сочи" });

    renderLogin({ loginKey: "AbCdEfGhIjKlMnOpQrStUvWx" });

    const flow = await screen.findByTestId("auth-flow");
    expect(flow).toHaveAttribute("data-registration-join", "false");
    expect(flow).toHaveAttribute("data-join-restart", "true");
    expect(flow).toHaveAttribute("data-return-to", "/join?role=store");
  });

  it("keeps explicit agent registration URL behavior", async () => {
    savePreAuthConsentSnapshot("agent", qaPreAuthConsents.requirements, createPreAuthAttemptId());
    renderLogin({
      registrationAgentJoin: true,
      returnTo: "/join?phase=finish&role=agent",
    });

    const flow = await screen.findByTestId("auth-flow");
    expect(flow).toHaveAttribute("data-registration-join", "true");
    expect(flow).toHaveAttribute("data-join-restart", "false");
    expect(flow).toHaveAttribute("data-return-to", "/join?phase=finish&role=agent");
    expect(flow).toHaveAttribute("data-join-kind", "agent");
  });

  it("does not treat ordinary employee-style login as join registration", async () => {
    renderLogin({ returnTo: "/invite/EMP-1" });

    await waitFor(() => {
      expect(screen.getByTestId("auth-flow")).toBeInTheDocument();
    });
    expect(screen.getByTestId("auth-flow")).toHaveAttribute("data-registration-join", "false");
    expect(screen.getByTestId("auth-flow")).toHaveAttribute("data-join-restart", "false");
    expect(screen.getByTestId("auth-flow")).toHaveAttribute("data-return-to", "/invite/EMP-1");
    expect(screen.queryByTestId("login-registration-hydrating")).toBeNull();
  });
});
