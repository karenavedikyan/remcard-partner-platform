import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PartnerInviteDialog } from "./PartnerInviteDialog";
import type { PartnerSearchResult, ProProfileResponse } from "@/lib/types";
import { buildPartnershipInviteShareText } from "@/lib/partner-directions/invite-share-text";

const api = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/api-client", () => ({ remcardFetch: api, RemcardApiError: class extends Error {} }));
vi.mock("@/lib/certificate-policy/api", () => ({
  fetchCertificatePolicyWorkspace: vi.fn(async () => ({
    ok: true,
    workspace: {
      general: {
        effective: {
          validityDays: 30,
          purchaseLimit: 4,
          minimumPurchaseAmount: null,
          promotionsCompatible: true,
          exclusionsText: null,
        },
      },
    },
  })),
}));

const company = {
  id: "t-company",
  displayName: "Опт Групп",
  partnerType: "COMPANY",
  city: "Казань",
  storeCategories: ["doors"],
  specializations: [],
  organizationName: null,
} as unknown as PartnerSearchResult;

const profile = {
  user: {
    id: "me",
    partnerType: "STORE",
    partnerActivities: ["STORE"],
    displayName: "Мой магазин",
    storeCategories: ["doors", "flooring"],
    specializations: [],
  },
  organization: { id: "org", name: "Студия дверей", catalogStatus: "APPROVED" },
  programs: [],
} as unknown as ProProfileResponse;

afterEach(() => {
  vi.restoreAllMocks();
});

beforeEach(() => {
  api.mockReset().mockResolvedValue({
    ok: true,
    cabinetUrl: "https://prof.example/partners?tab=incoming",
  });
  process.env.NEXT_PUBLIC_APP_URL = "https://prof.example";
});

function mount() {
  const onClose = vi.fn();
  const onSent = vi.fn();
  render(
    <PartnerInviteDialog
      target={company}
      meProfile={profile}
      busy={false}
      onClose={onClose}
      onSent={onSent}
      showSentState
      audience="business-store-r04"
      initialDirection="INVITER_RECEIVES"
    />,
  );
  return { onClose, onSent };
}

async function sendInvite() {
  const flooringCard = screen.getByText("Напольные покрытия").closest("[data-excluded]") as HTMLElement;
  await userEvent.click(within(flooringCard).getByLabelText("Напольные покрытия: Исключить"));
  const doorsPercent = screen.getByLabelText("Процент: Двери");
  await userEvent.clear(doorsPercent);
  await userEvent.type(doorsPercent, "12");
  const note = screen.getByLabelText(/Комментарий к приглашению/);
  await userEvent.type(note, "Ждём ответа");
  await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
  await screen.findByTestId("partner-direct-invite-ready");
}

describe("PartnerInviteDialog share text after send", () => {
  it("shows the share block after a successful invite", async () => {
    mount();
    expect(screen.queryByTestId("partner-direct-invite-share")).not.toBeInTheDocument();
    await sendInvite();
    const share = screen.getByTestId("partner-direct-invite-share");
    expect(share).toHaveTextContent("Партнёр получит уведомление");
    expect(share).toHaveTextContent("Знаете партнёра лично?");
    expect(screen.getByTestId("partner-direct-invite-share-text")).toBeInTheDocument();
    expect(screen.getByTestId("partner-direct-invite-copy-text")).toHaveTextContent(
      "Скопировать текст",
    );
  });

  it("fills ready text with partner name, percents, validity and cabinet link", async () => {
    mount();
    await sendInvite();
    const expected = buildPartnershipInviteShareText({
      partnerName: "Опт Групп",
      inviterName: "Студия дверей",
      terms: [
        { category: "doors", categoryLabel: "Двери", storePercent: 12, isExcluded: false },
        { category: "flooring", categoryLabel: "Напольные покрытия", storePercent: 0, isExcluded: true },
      ],
      restrictions: { validityDays: 30, purchaseLimit: 4 },
      note: "Ждём ответа",
      cabinetUrl: "https://prof.example/partners?tab=incoming",
    });
    expect(screen.getByTestId("partner-direct-invite-share-text")).toHaveValue(expected);
    expect(expected).toContain("Опт Групп");
    expect(expected).toContain("Двери: 12%");
    expect(expected).toContain("Срок скидки: 30 дн. Покупок: 4.");
    expect(expected).toContain("https://prof.example/partners?tab=incoming");
    expect(expected).not.toContain("Напольные покрытия");
  });

  it("copies the exact ready text through clipboard.writeText", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    mount();
    await sendInvite();
    const value = (screen.getByTestId("partner-direct-invite-share-text") as HTMLTextAreaElement)
      .value;
    await userEvent.click(screen.getByTestId("partner-direct-invite-copy-text"));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(value);
      expect(screen.getByTestId("partner-direct-invite-share-status")).toHaveTextContent(
        "Скопировано. Можно вставить в сообщение.",
      );
    });
  });

  it("selects the text and shows a hint when the clipboard fails", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    vi.spyOn(document, "execCommand").mockReturnValue(false);
    mount();
    await sendInvite();
    const field = screen.getByTestId("partner-direct-invite-share-text") as HTMLTextAreaElement;
    const selectSpy = vi.spyOn(field, "select");
    await userEvent.click(screen.getByTestId("partner-direct-invite-copy-text"));
    await waitFor(() => {
      expect(screen.getByTestId("partner-direct-invite-share-status")).toHaveTextContent(
        "Не удалось скопировать автоматически. Текст выделен: скопируйте его вручную.",
      );
    });
    expect(selectSpy).toHaveBeenCalled();
    expect(document.activeElement).toBe(field);
  });

  it("falls back to the partners section when cabinetUrl is absent", async () => {
    api.mockResolvedValue({ ok: true });
    mount();
    await sendInvite();
    const value = (screen.getByTestId("partner-direct-invite-share-text") as HTMLTextAreaElement)
      .value;
    expect(value).toContain("https://prof.example/partners");
    expect(value.trim().endsWith("https://prof.example/partners")).toBe(true);
  });

  it("uses the specialist display name in share text, never «я» or «Мы»", async () => {
    const specialistProfile = {
      user: {
        id: "me-spec",
        partnerType: "MASTER",
        partnerActivities: ["SERVICE"],
        displayName: "Мастер Иван",
        storeCategories: ["doors"],
        specializations: ["L1-9"],
      },
      organization: null,
      programs: [],
    } as unknown as ProProfileResponse;
    render(
      <PartnerInviteDialog
        target={company}
        meProfile={specialistProfile}
        busy={false}
        onClose={vi.fn()}
        onSent={vi.fn()}
        showSentState
        audience="specialist-r04"
        initialDirection="INVITER_RECEIVES"
      />,
    );
    // Context may still use usLabel («я» / displayName); share text must use inviterShareName.
    expect(screen.getByRole("heading", { name: "Пригласить рекомендовать меня" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    const value = (await screen.findByTestId("partner-direct-invite-share-text") as HTMLTextAreaElement)
      .value;
    expect(value).toContain("Мастер Иван приглашает вас к сотрудничеству в RemCard.");
    expect(value).not.toMatch(/\bя приглашает/);
    expect(value).not.toContain("Мы приглашает");
  });

  it("falls back to RemCard in share text when specialist usLabel would be «я»", async () => {
    const namelessSpecialist = {
      user: {
        id: "me-spec-empty",
        partnerType: "MASTER",
        partnerActivities: ["SERVICE"],
        displayName: "  ",
        storeCategories: ["doors"],
        specializations: [],
      },
      organization: null,
      programs: [],
    } as unknown as ProProfileResponse;
    render(
      <PartnerInviteDialog
        target={company}
        meProfile={namelessSpecialist}
        busy={false}
        onClose={vi.fn()}
        onSent={vi.fn()}
        showSentState
        audience="specialist-r04"
        initialDirection="INVITER_RECEIVES"
      />,
    );
    expect(screen.getByTestId("partner-invite-direction-context")).toHaveTextContent("«я»");
    await userEvent.click(screen.getByRole("button", { name: "Отправить запрос" }));
    const value = (await screen.findByTestId("partner-direct-invite-share-text") as HTMLTextAreaElement)
      .value;
    expect(value).toContain("RemCard приглашает вас к сотрудничеству в RemCard.");
    expect(value).not.toMatch(/\bя приглашает/);
    expect(value).not.toContain("Мы приглашает");
  });
});
