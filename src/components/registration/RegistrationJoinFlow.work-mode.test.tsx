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
    { kind: "service" as const, id: "tiles", label: "Плитка" },
    { kind: "service" as const, id: "install", label: "Монтаж" },
  ],
  stages: [{ kind: "stage" as const, id: "L1-0", label: "Диагностика" }],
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
  await screen.findByTestId("wm-picker");
  await waitFor(() => {
    expect(screen.getByTestId("wm-kinds")).toBeInTheDocument();
  });
}

describe("RegistrationJoinFlow work mode (real WorkModePicker)", () => {
  beforeEach(() => {
    clearAllRegistrationDrafts();
    navigation.joinSearchParams = new URLSearchParams("");
    vi.clearAllMocks();
  });

  it("opens separate works section and keeps checkbox checked", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    expect(screen.getByTestId("wm-kinds")).not.toBeChecked();
    await user.click(screen.getByTestId("wm-kinds"));
    expect(screen.getByTestId("wm-kinds")).toBeChecked();
    expect(screen.getByTestId("wm-kinds-fold")).toHaveAttribute("data-open");
    expect(screen.getByTestId("wm-list")).toBeVisible();
  });

  it("blocks continue with prototype error when kinds section is open but empty", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-kinds"));
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    expect(await screen.findByTestId("wm-error")).toHaveTextContent(
      /отметьте хотя бы один вид работ/i,
    );
    expect(screen.queryByText(/выберите хотя бы один вариант/i)).toBeNull();
    expect(screen.queryByTestId("auth-flow")).toBeNull();
    expect(screen.getByTestId("wm-picker")).toBeInTheDocument();
  });

  it("shows only picker error and clears it after valid selection", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-kinds"));
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    expect(await screen.findByTestId("wm-error")).toBeInTheDocument();
  await user.click(
      screen.getByTestId("wm-list").querySelector('[data-wm-chip="doors"] input') as Element,
    );
    expect(screen.queryByTestId("wm-error")).toBeNull();
  });

  it("blocks turnkey with open empty kinds section", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-turnkey"));
    await user.click(screen.getByTestId("wm-kinds"));
    await user.click(screen.getByRole("button", { name: /^продолжить$/i }));
    expect(await screen.findByTestId("wm-error")).toHaveTextContent(
      /отметьте хотя бы один вид работ/i,
    );
    expect(screen.queryByTestId("auth-flow")).toBeNull();
  });

  it("keeps search query when selecting a kind chip", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-kinds"));
    const search = screen.getByRole("searchbox", { name: /найти вид работ/i });
    await user.type(search, "двер");
    const doorsInput = screen
      .getByTestId("wm-list")
      .querySelector('[data-wm-chip="doors"] input') as HTMLInputElement;
    await user.click(doorsInput);
    expect(doorsInput).toBeChecked();
    expect(screen.getByTestId("wm-kinds-fold")).toHaveAttribute("data-open");
    expect(search).toHaveValue("двер");
    expect(loadRegistrationDraft("specialist")?.fields.serviceSpecializationIds).toEqual(["doors"]);
  });

  it("supports turnkey and separate kinds together", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-turnkey"));
    await user.click(screen.getByTestId("wm-kinds"));
    await user.click(
      screen.getByTestId("wm-list").querySelector('[data-wm-chip="tiles"] input') as Element,
    );
    expect(screen.getByTestId("wm-turnkey")).toBeChecked();
    expect(screen.getByTestId("wm-kinds")).toBeChecked();
    expect(loadRegistrationDraft("specialist")?.fields.serviceSpecializationIds.sort()).toEqual(
      ["renovation", "tiles"].sort(),
    );
  });

  it("keeps chip selection when closing and reopening separate works section", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-turnkey"));
    await user.click(screen.getByTestId("wm-kinds"));
    await user.click(
      screen.getByTestId("wm-list").querySelector('[data-wm-chip="doors"] input') as Element,
    );
    await user.click(screen.getByTestId("wm-kinds"));
    expect(screen.getByTestId("wm-kinds")).not.toBeChecked();
    expect(loadRegistrationDraft("specialist")?.fields.serviceSpecializationIds).toEqual([
      "renovation",
    ]);
    await user.click(screen.getByTestId("wm-kinds"));
    const doorsInput = screen
      .getByTestId("wm-list")
      .querySelector('[data-wm-chip="doors"] input') as HTMLInputElement;
    expect(doorsInput).toBeChecked();
  });

  it("adds custom work as pending chip without unknown service id", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-kinds"));
    await user.type(
      screen.getByRole("textbox", { name: /свой вариант вида работ/i }),
      "Монтаж перегородок",
    );
    await user.click(screen.getByTestId("wm-own-add"));
    const pending = screen
      .getByTestId("wm-list")
      .querySelector("[data-wm-pending] input") as HTMLInputElement;
    expect(pending).toBeChecked();
    expect(screen.getByTestId("wm-chip-pending-badge")).toHaveTextContent("на проверке");
    expect(loadRegistrationDraft("specialist")?.fields.serviceSpecializationIds).toEqual([]);
    expect(
      loadRegistrationDraft("specialist")?.fields.workModeUiSnapshot?.pendingProposals[0]
        ?.label,
    ).toBe("Монтаж перегородок");
  });

  it("keeps resolved custom label selection after another click", async () => {
    const user = userEvent.setup();
    await renderDirectionsStep();
    await user.click(screen.getByTestId("wm-kinds"));
    await user.type(
      screen.getByRole("textbox", { name: /свой вариант вида работ/i }),
      "двери",
    );
    await user.click(screen.getByTestId("wm-own-add"));
    const doorsInput = screen
      .getByTestId("wm-list")
      .querySelector('[data-wm-chip="doors"] input') as HTMLInputElement;
    expect(doorsInput).toBeChecked();
    await user.click(screen.getByTestId("wm-turnkey"));
    await user.click(screen.getByTestId("wm-turnkey"));
    expect(doorsInput).toBeChecked();
    expect(screen.getByTestId("wm-kinds")).toBeChecked();
  });
});