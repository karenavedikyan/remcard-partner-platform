import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Partnership } from "@/lib/types";
import {
  PartnerIncomingReminderBanner,
  PartnerRequestReminderBlock,
} from "./PartnerRequestReminderBlock";
import { PartnerPartnershipDetailDialog } from "./PartnerPartnershipDetailDialog";
import { resetBodyScrollLockForTests } from "@/lib/dialog-focus";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api-client")>("@/lib/api-client");
  class RemcardApiError extends Error {
    status: number;
    body: unknown;
    constructor(status: number, message: string, body: unknown = null) {
      super(message);
      this.name = "RemcardApiError";
      this.status = status;
      this.body = body;
    }
  }
  return {
    ...actual,
    remcardFetch: api,
    RemcardApiError,
  };
});
vi.mock("@/lib/certificate-policy/api", () => ({
  fetchCertificatePolicyWorkspace: vi.fn(async () => ({ ok: true, workspace: { counterparties: [] } })),
}));
vi.mock("@/components/certificate-policy/CertificatePolicyDialog", () => ({
  CertificatePolicyDialog: () => null,
}));

const ME = "me";

function invitedOutgoing(overrides: Partial<Partnership> = {}): Partnership {
  return {
    id: "row-remind",
    status: "INVITED",
    initiatedBy: ME,
    pendingProposedBy: null,
    note: null,
    createdAt: "2026-11-30T10:00:00.000Z",
    updatedAt: "2026-11-30T10:00:00.000Z",
    storeUserId: ME,
    proUserId: "other",
    terms: [],
    storeUser: {
      id: ME,
      displayName: "Мастерская интерьера",
      organizationName: "Мастерская интерьера",
      city: "Казань",
      specializations: [],
      storeCategories: [],
      partnerType: "STORE",
    },
    proUser: {
      id: "other",
      displayName: "Партнёр",
      city: "Казань",
      specializations: [],
      storeCategories: [],
      partnerType: "COMPANY",
    },
    listPreference: { personalAlias: null, archivedAt: null, hiddenAt: null },
    directionInfo: {
      direction: "outgoing",
      issuerUserId: ME,
      receiverUserId: "other",
      legacyInverted: false,
      counterpartyUserId: "other",
      reversePartnershipId: null,
      reverseStatus: null,
    },
    ...overrides,
  } as Partnership;
}

beforeEach(() => {
  api.mockReset();
  resetBodyScrollLockForTests();
  process.env.NEXT_PUBLIC_APP_URL = "https://prof.example";
});

describe("PartnerRequestReminderBlock", () => {
  it("renders for INVITED initiator even when reminder is missing", () => {
    render(
      <PartnerRequestReminderBlock
        partnership={invitedOutgoing({ reminder: undefined })}
        meId={ME}
      />,
    );
    expect(screen.getByTestId("partner-request-reminder-block")).toHaveTextContent(
      "Партнёр ещё не ответил",
    );
    expect(screen.queryByTestId("partner-request-reminder-age")).not.toBeInTheDocument();
    expect(screen.getByTestId("partner-request-reminder-submit")).toBeEnabled();
    const share = (
      screen.getByTestId("partner-request-reminder-share-text") as HTMLTextAreaElement
    ).value;
    expect(share).toContain("Мастерская интерьера хочет рекомендовать вас");
    expect(share).toContain("/partners?terms=row-remind");
  });

  it("shows age from reminder.sentAt and disables when canRemind=false", () => {
    const now = Date.parse("2026-12-03T12:00:00.000Z");
    render(
      <PartnerRequestReminderBlock
        partnership={invitedOutgoing({
          reminder: {
            sentAt: "2026-12-01T12:00:00.000Z",
            canRemind: false,
            nextRemindAt: "2026-12-04T15:30:00.000Z",
          },
        })}
        meId={ME}
        nowMs={now}
      />,
    );
    expect(screen.getByTestId("partner-request-reminder-age")).toHaveTextContent(
      "Запрос отправлен 2 дня назад",
    );
    expect(screen.getByTestId("partner-request-reminder-submit")).toBeDisabled();
    expect(screen.getByTestId("partner-request-reminder-cooldown")).toHaveTextContent(
      "Повторно напомнить можно",
    );
  });

  it("shows limit exhausted caption", () => {
    render(
      <PartnerRequestReminderBlock
        partnership={invitedOutgoing({
          reminder: {
            sentAt: "2026-11-01T00:00:00.000Z",
            canRemind: false,
            nextRemindAt: null,
            remindCount: 3,
          },
        })}
        meId={ME}
      />,
    );
    expect(screen.getByTestId("partner-request-reminder-cooldown")).toHaveTextContent(
      "Лимит напоминаний исчерпан",
    );
  });

  it("POSTs remind and shows success with messenger delivery", async () => {
    api.mockResolvedValueOnce({
      success: true,
      delivery: { messenger: true, cabinet: true },
      reminder: {
        sentAt: "2026-11-30T10:00:00.000Z",
        canRemind: false,
        nextRemindAt: "2026-12-04T12:00:00.000Z",
        remindCount: 1,
      },
    });
    render(
      <PartnerRequestReminderBlock
        partnership={invitedOutgoing({
          reminder: {
            sentAt: "2026-11-30T10:00:00.000Z",
            canRemind: true,
          },
        })}
        meId={ME}
      />,
    );
    await userEvent.click(screen.getByTestId("partner-request-reminder-submit"));
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith("/api/partnership/row-remind/remind", {
        method: "POST",
        body: {},
        signal: undefined,
      }),
    );
    expect(await screen.findByTestId("partner-request-reminder-success")).toHaveTextContent(
      "Напоминание отправлено",
    );
    expect(screen.getByTestId("partner-request-reminder-success")).toHaveTextContent(
      "MAX или Telegram",
    );
    expect(screen.getByTestId("partner-request-reminder-submit")).toBeDisabled();
    expect(screen.getByTestId("partner-request-reminder-submit")).toHaveTextContent(
      "Напоминание отправлено",
    );
  });

  it("explains cabinet-only when messenger delivery is false", async () => {
    api.mockResolvedValueOnce({
      success: true,
      delivery: { messenger: false, cabinet: true },
    });
    render(
      <PartnerRequestReminderBlock partnership={invitedOutgoing()} meId={ME} />,
    );
    await userEvent.click(screen.getByTestId("partner-request-reminder-submit"));
    const success = await screen.findByTestId("partner-request-reminder-success");
    expect(success).toHaveTextContent("кабинете RemCard");
    expect(success).not.toHaveTextContent("MAX или Telegram");
  });

  it("surfaces 429 with nextRemindAt and 404 fallback", async () => {
    const { RemcardApiError } = await import("@/lib/api-client");
    api.mockRejectedValueOnce(
      new RemcardApiError(429, "Подождите", {
        nextRemindAt: "2026-12-04T18:00:00.000Z",
      }),
    );
    const { rerender } = render(
      <PartnerRequestReminderBlock partnership={invitedOutgoing()} meId={ME} />,
    );
    await userEvent.click(screen.getByTestId("partner-request-reminder-submit"));
    expect(await screen.findByTestId("partner-request-reminder-error")).toHaveTextContent(
      "Повторно напомнить можно",
    );

    api.mockRejectedValueOnce(new RemcardApiError(404, "not found"));
    rerender(
      <PartnerRequestReminderBlock
        partnership={invitedOutgoing({ id: "row-2" })}
        meId={ME}
      />,
    );
    await userEvent.click(screen.getByTestId("partner-request-reminder-submit"));
    expect(await screen.findByTestId("partner-request-reminder-error")).toHaveTextContent(
      "Напоминание пока недоступно, попробуйте позже.",
    );
  });

  it("surfaces 429 limit and network errors without a dead end", async () => {
    const { RemcardApiError } = await import("@/lib/api-client");
    api.mockRejectedValueOnce(
      new RemcardApiError(429, "Лимит", { remindCount: 3 }),
    );
    const { unmount } = render(
      <PartnerRequestReminderBlock partnership={invitedOutgoing()} meId={ME} />,
    );
    await userEvent.click(screen.getByTestId("partner-request-reminder-submit"));
    expect(await screen.findByTestId("partner-request-reminder-error")).toHaveTextContent(
      "Лимит напоминаний исчерпан",
    );
    unmount();

    api.mockRejectedValueOnce(new RemcardApiError(0, "Сетевая ошибка"));
    render(<PartnerRequestReminderBlock partnership={invitedOutgoing()} meId={ME} />);
    await userEvent.click(screen.getByTestId("partner-request-reminder-submit"));
    expect(await screen.findByTestId("partner-request-reminder-error")).toHaveTextContent(
      "Проверьте интернет",
    );
  });
});

describe("PartnerPartnershipDetailDialog reminder integration", () => {
  it("shows reminder for INVITED initiator and hides for receiver/ACTIVE", () => {
    const { rerender, unmount } = render(
      <PartnerPartnershipDetailDialog
        partnership={invitedOutgoing()}
        meId={ME}
        open
        onClose={() => undefined}
      />,
    );
    expect(screen.getByTestId("partner-request-reminder")).toBeInTheDocument();

    rerender(
      <PartnerPartnershipDetailDialog
        partnership={invitedOutgoing({
          initiatedBy: "other",
          storeUserId: "other",
          proUserId: ME,
          incomingReminderAt: "2026-12-03T10:00:00.000Z",
        })}
        meId={ME}
        open
        onClose={() => undefined}
      />,
    );
    expect(screen.queryByTestId("partner-request-reminder")).not.toBeInTheDocument();
    expect(screen.getByTestId("partner-incoming-reminder-banner")).toHaveTextContent(
      "рекомендатель ждёт вашего ответа",
    );

    rerender(
      <PartnerPartnershipDetailDialog
        partnership={invitedOutgoing({ status: "ACTIVE" })}
        meId={ME}
        open
        onClose={() => undefined}
      />,
    );
    expect(screen.queryByTestId("partner-request-reminder")).not.toBeInTheDocument();
    unmount();
  });
});

describe("PartnerIncomingReminderBanner", () => {
  it("renders prototype copy", () => {
    render(<PartnerIncomingReminderBanner />);
    expect(screen.getByTestId("partner-incoming-reminder-banner")).toHaveTextContent(
      "Напоминание: рекомендатель ждёт вашего ответа на приглашение.",
    );
  });
});
