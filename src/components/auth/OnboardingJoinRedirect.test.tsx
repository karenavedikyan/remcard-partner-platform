import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OnboardingJoinRedirect } from "./OnboardingJoinRedirect";
import {
  clearAllRegistrationDrafts,
  saveRegistrationDraft,
  saveRegistrationInviteContext,
  saveRegistrationWizardState,
} from "@/lib/registration/draft";
import {
  clearPreAuthConsentSnapshot,
  createPreAuthAttemptId,
  isPreAuthMessengerGateReady,
  savePreAuthConsentSnapshot,
} from "@/lib/registration/pre-auth-consent";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
}));

const qaRequirements = [
  {
    kind: "PERSONAL_DATA" as const,
    legalDocumentId: "qa-privacy",
    version: "2026-11-01",
    documentUrl: "/privacy",
  },
  {
    kind: "TERMS" as const,
    legalDocumentId: "qa-terms",
    version: "2026-11-01",
    documentUrl: "/terms",
  },
  {
    kind: "PUBLIC_OFFER_PRO" as const,
    legalDocumentId: "qa-offer",
    version: "2026-11-01",
    documentUrl: "/legal/public-offer-pro",
  },
];

const qaCapability = {
  contractVersion: "2026-11-13.pre-auth-consent.v1",
  available: true,
  requirements: qaRequirements,
};

describe("OnboardingJoinRedirect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    replace.mockReset();
    sessionStorage.clear();
    localStorage.clear();
    clearAllRegistrationDrafts();
    clearPreAuthConsentSnapshot("agent");
  });

  it("replaces to join finish when local draft has name and city", async () => {
    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });

    render(<OnboardingJoinRedirect />);

    expect(screen.getByTestId("onboarding-join-redirecting")).toBeInTheDocument();
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/join?phase=finish&role=agent");
    });
  });

  it("replaces to /join when there is no local draft", async () => {
    render(<OnboardingJoinRedirect />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/join");
    });
  });

  it("new tab: empty sessionStorage still finishes from localStorage draft + consent snapshot", async () => {
    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });
    savePreAuthConsentSnapshot("agent", qaRequirements, createPreAuthAttemptId());
    sessionStorage.clear();

    expect(isPreAuthMessengerGateReady("agent", qaCapability)).toBe(true);

    render(<OnboardingJoinRedirect />);
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/join?phase=finish&role=agent");
    });
  });

  it("new tab: finish redirect keeps stored invite without query", async () => {
    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });
    saveRegistrationInviteContext({
      invite: "INVITE-BOT",
      returnTo: "/invite/INVITE-BOT",
    });
    sessionStorage.clear();

    render(<OnboardingJoinRedirect />);
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith(
        expect.stringMatching(
          /\/join\?phase=finish&role=agent&invite=INVITE-BOT&returnTo=%2Finvite%2FINVITE-BOT/,
        ),
      );
    });
  });
});
