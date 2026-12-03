import { RemcardApiError, remcardFetch, partnershipRemindPath } from "@/lib/api-client";
import type { Partnership, PartnershipRemindResponse, PartnershipReminder } from "@/lib/types";

const MS_PER_DAY = 86_400_000;
export const PARTNERSHIP_REMIND_LIMIT = 3;

export function partnershipReminderVisible(
  partnership: Partnership,
  meId: string,
): boolean {
  return partnership.status === "INVITED" && partnership.initiatedBy === meId;
}

export function partnershipIncomingReminderBannerVisible(
  partnership: Partnership,
  meId: string,
): boolean {
  if (partnership.initiatedBy === meId) return false;
  const at = partnership.incomingReminderAt?.trim();
  return Boolean(at);
}

export function pluralRuDays(days: number): string {
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) return "день";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "дня";
  return "дней";
}

/** «Запрос отправлен сегодня» / «… N дней назад» from reminder.sentAt. */
export function formatRequestSentAge(sentAt: string, nowMs = Date.now()): string | null {
  const ts = new Date(sentAt).getTime();
  if (!Number.isFinite(ts)) return null;
  const elapsed = Math.max(0, nowMs - ts);
  if (elapsed < MS_PER_DAY) return "Запрос отправлен сегодня";
  const days = Math.floor(elapsed / MS_PER_DAY);
  return `Запрос отправлен ${days} ${pluralRuDays(days)} назад`;
}

export function formatNextRemindAt(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return iso;
  return date.toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function reminderCooldownCaption(reminder: PartnershipReminder | null | undefined): string | null {
  if (!reminder || reminder.canRemind) return null;
  const next = reminder.nextRemindAt?.trim();
  if (next) {
    return `Повторно напомнить можно ${formatNextRemindAt(next)}`;
  }
  return "Лимит напоминаний исчерпан";
}

export function remindSuccessCaption(messengerDelivered: boolean | undefined): string {
  if (messengerDelivered === false) {
    return "Напоминание отправлено: уведомление в кабинете RemCard. Повторно напомнить можно через 24 часа.";
  }
  return "Напоминание отправлено: уведомление в кабинете RemCard и сообщение в MAX или Telegram, если мессенджер подключён. Повторно напомнить можно через 24 часа.";
}

export function remindErrorMessage(caught: unknown): string {
  if (!(caught instanceof RemcardApiError)) {
    return "Не удалось отправить напоминание. Попробуйте ещё раз.";
  }
  if (caught.status === 0) {
    return "Не удалось связаться с сервером. Проверьте интернет и попробуйте ещё раз.";
  }
  if (caught.status === 404) {
    return "Напоминание пока недоступно, попробуйте позже.";
  }
  if (caught.status === 403) {
    return (
      caught.message?.trim() ||
      "Нет права отправить напоминание. Обновите страницу или откройте запрос заново."
    );
  }
  if (caught.status === 409) {
    return (
      caught.message?.trim() ||
      "Статус запроса изменился. Обновите список партнёров и откройте запрос снова."
    );
  }
  if (caught.status === 429) {
    const next = caught.body?.nextRemindAt?.trim();
    if (next) {
      return `Повторно напомнить можно ${formatNextRemindAt(next)}. Подождите до этого времени.`;
    }
    const count = caught.body?.remindCount;
    if (typeof count === "number" && count >= PARTNERSHIP_REMIND_LIMIT) {
      return "Лимит напоминаний исчерпан (не больше 3 раз).";
    }
    const fromBody = caught.message?.trim();
    if (fromBody && /лимит/i.test(fromBody)) {
      return fromBody.endsWith(".") ? fromBody : `${fromBody}.`;
    }
    if (fromBody) {
      return `${fromBody} Повторно напомнить можно через 24 часа или когда лимит обновится.`;
    }
    return "Лимит напоминаний или пауза 24 часа. Попробуйте позже.";
  }
  const fromBody = caught.message?.trim();
  return fromBody
    ? `${fromBody}${/[.!?…]$/.test(fromBody) ? "" : "."} Попробуйте ещё раз.`
    : "Не удалось отправить напоминание. Попробуйте ещё раз.";
}

export async function postPartnershipRemind(
  partnershipId: string,
  signal?: AbortSignal,
): Promise<PartnershipRemindResponse> {
  return remcardFetch<PartnershipRemindResponse>(partnershipRemindPath(partnershipId), {
    method: "POST",
    body: {},
    signal,
  });
}

export function initiatorShareName(partnership: Partnership, meId: string): string {
  const me =
    partnership.storeUserId === meId
      ? partnership.storeUser
      : partnership.proUserId === meId
        ? partnership.proUser
        : partnership.initiatedBy === partnership.storeUserId
          ? partnership.storeUser
          : partnership.proUser;
  return me.organizationName?.trim() || me.displayName?.trim() || "RemCard";
}
