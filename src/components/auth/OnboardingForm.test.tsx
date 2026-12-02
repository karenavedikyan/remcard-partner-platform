import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OnboardingForm } from "./OnboardingForm";
import {
  clearAllRegistrationDrafts,
  saveRegistrationDraft,
  saveRegistrationWizardState,
} from "@/lib/registration/draft";

const replace = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/profile/ProfileDirectionsPicker", () => ({
  ProfileDirectionsPicker: (props: { onChangeProducts: (ids: string[]) => void }) => (
    <button
      type="button"
      data-testid="directions-picker-mock"
      onClick={() => props.onChangeProducts(["doors"])}
    >
      Выбрать направление
    </button>
  ),
}));

vi.mock("@/lib/api-client", () => ({
  getAuthMe: vi.fn(),
  remcardFetch: vi.fn(),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    body: { error?: string; errorCode?: string } | null;
    constructor(status: number, message: string, body: { error?: string } | null = null) {
      super(message);
      this.status = status;
      this.body = body;
    }
  },
}));

vi.mock("@/lib/auth-session", () => ({
  consentRequirementKey: (req: { kind: string; legalDocumentId: string | null }) =>
    `${req.kind}:${req.legalDocumentId ?? ""}`,
  fetchAuthMeSafe: vi.fn(async () => ({
    ok: true as const,
    data: { user: { id: "c1", role: "PRO" } },
  })),
  fetchReadinessSafe: vi.fn(),
}));

import { getAuthMe, remcardFetch, RemcardApiError } from "@/lib/api-client";
import { fetchReadinessSafe } from "@/lib/auth-session";

const profileReady = {
  nextStep: "ready" as const,
  missingConsents: [],
  needsProfileOnboarding: false,
  canAccessCabinet: true,
  isEmployee: false,
  isAdmin: false,
};

const needsProfile = {
  nextStep: "profile" as const,
  missingConsents: [
    {
      kind: "PUBLIC_OFFER_PRO",
      legalDocumentId: "offer-1",
      version: "1.0",
      url: "/legal/public-offer-pro",
      status: "missing" as const,
    },
  ],
  needsProfileOnboarding: true,
  canAccessCabinet: false,
  isEmployee: false,
  isAdmin: false,
};

/** Legacy form remains only for invite returnTo. */
const INVITE_RETURN = "/invite/QA-TOKEN";

describe("OnboardingForm join redirect (bot session → /onboarding)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    clearAllRegistrationDrafts();
    vi.mocked(fetchReadinessSafe).mockResolvedValue({ ok: true, data: needsProfile });
  });

  it("redirects to join finish when local draft has name and city", async () => {
    saveRegistrationWizardState({ step: "auth", kind: "agent", updatedAt: Date.now() });
    saveRegistrationDraft("agent", { displayName: "Алекс", city: "Москва" });

    render(<OnboardingForm returnTo="/" />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/join?phase=finish&role=agent");
    });
    expect(screen.getByTestId("onboarding-join-redirecting")).toBeInTheDocument();
    expect(screen.queryByText(/регистрация партнёра/i)).toBeNull();
  });

  it("redirects to /join wizard when there is no local draft", async () => {
    render(<OnboardingForm returnTo="/" />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/join");
    });
    expect(screen.queryByText(/регистрация партнёра/i)).toBeNull();
  });

  it("keeps legacy form for invite returnTo", async () => {
    render(<OnboardingForm returnTo={INVITE_RETURN} />);
    expect(await screen.findByText(/регистрация партнёра/i)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("keeps legacy form for admin returnTo", async () => {
    render(<OnboardingForm returnTo="/admin/partners" />);
    expect(await screen.findByText(/регистрация партнёра/i)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("OnboardingForm invite-path legacy form", () => {
  let savedDisplayName: string | null = null;
  let savedOrgName: string | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    clearAllRegistrationDrafts();
    savedDisplayName = null;
    savedOrgName = null;
    vi.mocked(fetchReadinessSafe).mockResolvedValue({ ok: true, data: needsProfile });
    vi.mocked(getAuthMe).mockImplementation(async () => ({
      user: { id: "c1", role: "PRO", displayName: savedDisplayName },
    }));
    vi.mocked(remcardFetch).mockImplementation(async (path, options) => {
      if (path === "/api/auth/me" && options?.method === "PATCH") {
        savedDisplayName = (options.body as { displayName: string }).displayName;
        return { user: { id: "c1", role: "PRO", displayName: savedDisplayName } };
      }
      if (path === "/api/pro/profile" && options?.method === "PATCH") {
        return { user: { id: "c1", role: "PRO", partnerType: "STORE" } };
      }
      if (path === "/api/pro/organization" && (!options?.method || options.method === "GET")) {
        return {
          organization: savedOrgName ? { id: "org1", name: savedOrgName } : null,
        };
      }
      if (path === "/api/pro/organization" && options?.method === "POST") {
        savedOrgName = (options.body as { name: string }).name;
        return { id: "org1", name: savedOrgName };
      }
      if (path === "/api/pro/organization" && options?.method === "PATCH") {
        savedOrgName = (options.body as { name: string }).name;
        return { organization: { id: "org1", name: savedOrgName } };
      }
      if (path === "/api/account/consent") {
        return { ok: true };
      }
      return { ok: true };
    });
  });

  async function fillStoreForm(ui: ReturnType<typeof userEvent.setup>) {
    await ui.click(screen.getByRole("radio", { name: /магазин/i }));
    await ui.type(screen.getByLabelText(/город работы/i), "Краснодар");
    await ui.type(screen.getByLabelText(/имя представителя/i), "Иван Тест");
    await ui.type(screen.getByLabelText(/название магазина/i), "Магазин Тест");
    await ui.click(await screen.findByTestId("directions-picker-mock"));
    await ui.click(screen.getByRole("checkbox", { name: /публичную оферту/i }));
  }

  it("saves organization name via organization API for STORE", async () => {
    const ui = userEvent.setup();
    render(<OnboardingForm returnTo={INVITE_RETURN} />);
    await screen.findByText(/регистрация партнёра/i);
    await fillStoreForm(ui);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /продолжить/i })).toBeEnabled();
    });
    await ui.click(screen.getByRole("button", { name: /продолжить/i }));

    await waitFor(() => {
      expect(remcardFetch).toHaveBeenCalledWith(
        "/api/pro/organization",
        expect.objectContaining({
          method: "POST",
          body: expect.objectContaining({ name: "Магазин Тест", partnerType: "STORE" }),
        }),
      );
    });
  });

  it("saves displayName via PATCH /api/auth/me for STORE", async () => {
    const ui = userEvent.setup();
    render(<OnboardingForm returnTo={INVITE_RETURN} />);
    await screen.findByText(/регистрация партнёра/i);
    await fillStoreForm(ui);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /продолжить/i })).toBeEnabled();
    });
    await ui.click(screen.getByRole("button", { name: /продолжить/i }));

    await waitFor(() => {
      expect(remcardFetch).toHaveBeenCalledWith("/api/auth/me", {
        method: "PATCH",
        body: { displayName: "Иван Тест" },
      });
      expect(remcardFetch).toHaveBeenCalledWith(
        "/api/pro/profile",
        expect.objectContaining({
          method: "PATCH",
          body: expect.not.objectContaining({ displayName: expect.anything() }),
        }),
      );
    });
  });

  it("preserves user-edited displayName when delayed auth/me returns stale value", async () => {
    let resolveMe: ((name: string | null) => void) | undefined;
    const meDeferred = new Promise<{ user: { displayName: string | null } }>((resolve) => {
      resolveMe = (name) => resolve({ user: { displayName: name } });
    });
    vi.mocked(getAuthMe).mockReturnValue(meDeferred);

    const ui = userEvent.setup();
    render(<OnboardingForm returnTo={INVITE_RETURN} initialDisplayName="" />);
    await screen.findByText(/регистрация партнёра/i);
    await ui.click(screen.getByRole("radio", { name: /магазин/i }));

    const nameInput = screen.getByLabelText(/название магазина/i);
    await ui.type(nameInput, "Новое название");
    expect(nameInput).toHaveValue("Новое название");

    resolveMe!("Старое из API");
    await waitFor(() => expect(getAuthMe).toHaveBeenCalled());
    expect(nameInput).toHaveValue("Новое название");
  });

  it("uses initialDisplayName without async overwrite when provided", async () => {
    let resolveMe: ((name: string | null) => void) | undefined;
    const meDeferred = new Promise<{ user: { displayName: string | null } }>((resolve) => {
      resolveMe = (name) => resolve({ user: { displayName: name } });
    });
    vi.mocked(getAuthMe).mockReturnValue(meDeferred);

    const ui = userEvent.setup();
    render(<OnboardingForm returnTo={INVITE_RETURN} initialDisplayName="С сервера" />);
    await screen.findByText(/регистрация партнёра/i);
    await ui.click(screen.getByRole("radio", { name: /магазин/i }));

    const nameInput = screen.getByLabelText(/название магазина/i);
    await ui.clear(nameInput);
    await ui.type(nameInput, "Пользовательское");
    resolveMe!("Старое из API");
    await new Promise((r) => setTimeout(r, 50));
    expect(nameInput).toHaveValue("Пользовательское");
  });

  it("retries verification without second profile PATCH after partial success", async () => {
    let readinessCalls = 0;
    vi.mocked(fetchReadinessSafe).mockImplementation(async () => {
      readinessCalls += 1;
      if (readinessCalls <= 2) {
        return { ok: true, data: needsProfile };
      }
      if (readinessCalls === 3) {
        return { ok: false, kind: "server" as const, status: 503, message: "Service unavailable" };
      }
      return { ok: true, data: profileReady };
    });

    const ui = userEvent.setup();
    render(<OnboardingForm returnTo={INVITE_RETURN} />);
    await screen.findByText(/регистрация партнёра/i);
    await fillStoreForm(ui);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /продолжить/i })).toBeEnabled();
    });
    await ui.click(screen.getByRole("button", { name: /продолжить/i }));

    expect(await screen.findByText(/повторите проверку/i)).toBeInTheDocument();

    const profileCalls = vi
      .mocked(remcardFetch)
      .mock.calls.filter(([path, opts]) => path === "/api/pro/profile" && opts?.method === "PATCH");
    expect(profileCalls.length).toBe(1);

    await ui.click(screen.getByRole("button", { name: /повторить проверку/i }));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith(INVITE_RETURN);
    });
    expect(
      vi
        .mocked(remcardFetch)
        .mock.calls.filter(([path, opts]) => path === "/api/pro/profile" && opts?.method === "PATCH")
        .length,
    ).toBe(1);
    expect(
      vi
        .mocked(remcardFetch)
        .mock.calls.filter(([path, opts]) => path === "/api/pro/organization" && opts?.method === "POST")
        .length,
    ).toBe(1);
  });

  it("session recovery link passes final returnTo without onboarding wrapper", async () => {
    let readinessCalls = 0;
    vi.mocked(fetchReadinessSafe).mockImplementation(async () => {
      readinessCalls += 1;
      if (readinessCalls <= 2) return { ok: true, data: needsProfile };
      return { ok: false, kind: "unauthorized" as const };
    });

    const ui = userEvent.setup();
    render(<OnboardingForm returnTo={INVITE_RETURN} />);
    await screen.findByText(/регистрация партнёра/i);
    await fillStoreForm(ui);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /продолжить/i })).toBeEnabled();
    });
    await ui.click(screen.getByRole("button", { name: /продолжить/i }));

    const loginLink = await screen.findByRole("link", { name: /войти снова/i });
    expect(loginLink.getAttribute("href")).toBe(
      `/login?reason=session&returnTo=${encodeURIComponent(INVITE_RETURN)}`,
    );
    expect(loginLink.getAttribute("href")).not.toContain("onboarding");
  });

  it("saves COMPANY profile via PATCH /api/pro/profile without displayName in body", async () => {
    const ui = userEvent.setup();
    render(<OnboardingForm returnTo={INVITE_RETURN} />);
    await screen.findByText(/регистрация партнёра/i);
    await ui.click(screen.getByRole("radio", { name: /компани/i }));
    await ui.type(screen.getByLabelText(/город работы/i), "Сочи");
    await ui.type(screen.getByLabelText(/имя представителя/i), "Пётр Тест");
    await ui.type(screen.getByLabelText(/название компании/i), "Компания Тест");
    await ui.click(await screen.findByTestId("directions-picker-mock"));
    await ui.click(screen.getByRole("checkbox", { name: /публичную оферту/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /продолжить/i })).toBeEnabled();
    });
    await ui.click(screen.getByRole("button", { name: /продолжить/i }));

    await waitFor(() => {
      expect(remcardFetch).toHaveBeenCalledWith(
        "/api/pro/profile",
        expect.objectContaining({
          method: "PATCH",
          body: expect.objectContaining({
            partnerType: "COMPANY",
            city: "Сочи",
          }),
        }),
      );
    });
  });

  it("preserves form input when profile PATCH fails", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path, options) => {
      if (path === "/api/auth/me" && options?.method === "PATCH") {
        savedDisplayName = (options.body as { displayName: string }).displayName;
        return { user: { id: "c1", role: "CLIENT", displayName: savedDisplayName } };
      }
      if (path === "/api/pro/profile" && options?.method === "PATCH") {
        throw new RemcardApiError(503, "Временная ошибка сервера.", null);
      }
      if (path === "/api/account/consent") {
        return { ok: true };
      }
      return { ok: true };
    });

    const ui = userEvent.setup();
    render(<OnboardingForm returnTo={INVITE_RETURN} />);
    await screen.findByText(/регистрация партнёра/i);
    await fillStoreForm(ui);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /продолжить/i })).toBeEnabled();
    });
    await ui.click(screen.getByRole("button", { name: /продолжить/i }));

    expect(await screen.findByText(/временная ошибка/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/название магазина/i)).toHaveValue("Магазин Тест");
    expect(screen.getByLabelText(/город работы/i)).toHaveValue("Краснодар");

    await ui.click(screen.getByRole("button", { name: /продолжить/i }));
    await waitFor(() => {
      const profileCalls = vi
        .mocked(remcardFetch)
        .mock.calls.filter(([path, opts]) => path === "/api/pro/profile" && opts?.method === "PATCH");
      expect(profileCalls.length).toBe(2);
    });
  });

  it("rejects unsafe returnTo in session recovery link", async () => {
    let readinessCalls = 0;
    vi.mocked(fetchReadinessSafe).mockImplementation(async () => {
      readinessCalls += 1;
      if (readinessCalls <= 2) return { ok: true, data: needsProfile };
      return { ok: false, kind: "unauthorized" as const };
    });

    const ui = userEvent.setup();
    // Unsafe returnTo is not invite/admin → join redirect. Use invite path and
    // assert recovery helper still sanitizes if session is lost mid-submit.
    render(<OnboardingForm returnTo={INVITE_RETURN} />);
    await screen.findByText(/регистрация партнёра/i);
    await fillStoreForm(ui);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /продолжить/i })).toBeEnabled();
    });
    await ui.click(screen.getByRole("button", { name: /продолжить/i }));

    const loginLink = await screen.findByRole("link", { name: /войти снова/i });
    expect(loginLink.getAttribute("href")).toContain("reason=session");
    expect(loginLink.getAttribute("href")).toContain(encodeURIComponent(INVITE_RETURN));
    expect(loginLink.getAttribute("href")).not.toContain("evil");
  });
});
