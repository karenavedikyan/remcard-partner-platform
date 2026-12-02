import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OnboardingJoinRedirect } from "./OnboardingJoinRedirect";
import {
  clearAllRegistrationDrafts,
  saveRegistrationDraft,
  saveRegistrationWizardState,
} from "@/lib/registration/draft";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
}));

describe("OnboardingJoinRedirect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    clearAllRegistrationDrafts();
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
});
