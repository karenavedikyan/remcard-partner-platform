/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor } from "@testing-library/react";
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
import type { RepairPathChange } from "@/lib/repair-path/selection";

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

const qaTaxonomy = {
  products: [],
  services: [
    { kind: "service" as const, id: "renovation", label: "Ремонт под ключ" },
    { kind: "service" as const, id: "doors", label: "Двери" },
  ],
  stages: [{ kind: "stage" as const, id: "L1-0", label: "Диагностика" }],
  path: { stages: [], blocks: [] },
};

vi.mock("@/lib/registration/capabilities", () => ({
  fetchRegistrationCapabilitiesClient: vi.fn().mockResolvedValue({
    contractVersion: "test",
    welcomeEnabled: true,
    agentRegistrationPathEnabled: true,
    joinRegistrationPathEnabled: true,
    legacyLoginPathEnabled: true,
    preAuthConsents: { contractVersion: "v1", available: true, requirements: [] },
  }),
}));

vi.mock("@/components/layout/ThemeToggle", () => ({
  ThemeToggle: () => null,
}));

vi.mock("@/lib/partner-taxonomy", () => ({
  fetchPartnerTaxonomy: vi.fn(async () => qaTaxonomy),
  fetchPublicPartnerTaxonomy: vi.fn(async () => qaTaxonomy),
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: () => <div data-testid="mock-directions-picker" />,
}));

const emitRepairPathChange = vi.fn();

vi.mock("@/components/repair-path/DirectionsRepairPathField", () => ({
  DirectionsRepairPathField: ({
    onChange,
  }: {
    onChange: (change: RepairPathChange) => void;
  }) => (
    <button
      type="button"
      data-testid="wm-path-stub-select"
      onClick={() =>
        onChange({
          productCategoryIds: [],
          serviceSpecializationIds: ["doors"],
          navigatorStageIds: ["L1-0"],
          ownDirections: [],
          extra: [],
        })
      }
    >
      Выбрать двери
    </button>
  ),
}));

vi.mock("@/lib/auth-session", () => ({
  fetchAuthMeSafe: vi.fn().mockResolvedValue({ ok: false }),
}));

vi.mock("@/lib/registration/join-finish", () => ({
  isJoinRegistrationKind: (k: string) =>
    k === "agent" || k === "specialist" || k === "store" || k === "company" || k === "employee",
  postRegistrationJoinFinish: vi.fn(),
  waitForRegistrationReady: vi.fn(),
}));

vi.mock("@/components/auth/AuthFlow", () => ({
  AuthFlow: () => <div data-testid="auth-flow" />,
}));

function JoinHarness() {
  const [, setEpoch] = useState(0);
  useEffect(() => {
    navigation.onJoinNavigate = () => setEpoch((v) => v + 1);
    return () => {
      navigation.onJoinNavigate = null;
    };
  }, []);
  return (
    <CookieConsentProvider>
      <RegistrationJoinFlow />
    </CookieConsentProvider>
  );
}

async function renderDirectionsStep() {
  saveRegistrationWizardState({ step: "directions", kind: "specialist", updatedAt: Date.now() });
  mergeRegistrationDraftFields("specialist", {
    displayName: "Алексей",
    city: "Казань",
    serviceSpecializationIds: [],
    productCategoryIds: [],
  });
  render(<JoinHarness />);
  await screen.findByTestId("wm-path-stub-select");
}

describe("RegistrationJoinFlow specialist repair path", () => {
  beforeEach(() => {
    clearAllRegistrationDrafts();
    navigation.joinSearchParams = new URLSearchParams("");
    vi.clearAllMocks();
    emitRepairPathChange.mockReset();
  });

  it("blocks continue with prototype validation when nothing selected", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    expect(await screen.findByText(/выберите хотя бы одну специальность/i)).toBeInTheDocument();
    expect(screen.queryByTestId("auth-flow")).toBeNull();
  });

  it("persists selection to draft and advances after valid pick", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-path-stub-select"));
    await waitFor(() =>
      expect(loadRegistrationDraft("specialist")?.fields.serviceSpecializationIds).toEqual([
        "doors",
      ]),
    );
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    expect(await screen.findByTestId("registration-auth-summary")).toBeInTheDocument();
  });
});