import { describe, expect, it } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import type { Partnership } from "@/lib/types";
import {
  formatNextRemindAt,
  formatRequestSentAge,
  partnershipIncomingReminderBannerVisible,
  partnershipReminderVisible,
  pluralRuDays,
  remindErrorMessage,
  remindSuccessCaption,
  reminderCooldownCaption,
} from "./request-reminder";

const base = {
  id: "p1",
  pendingProposedBy: null,
  note: null,
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-01T10:00:00.000Z",
  storeUserId: "me",
  proUserId: "other",
  terms: [],
  storeUser: {
    id: "me",
    displayName: "Мы",
    city: null,
    specializations: [],
    storeCategories: [],
    partnerType: "STORE",
  },
  proUser: {
    id: "other",
    displayName: "Они",
    city: null,
    specializations: [],
    storeCategories: [],
    partnerType: "COMPANY",
  },
} as unknown as Partnership;

describe("request-reminder helpers", () => {
  it("shows reminder only for INVITED initiator", () => {
    expect(
      partnershipReminderVisible(
        { ...base, status: "INVITED", initiatedBy: "me" },
        "me",
      ),
    ).toBe(true);
    expect(
      partnershipReminderVisible(
        { ...base, status: "INVITED", initiatedBy: "me" },
        "other",
      ),
    ).toBe(false);
    expect(
      partnershipReminderVisible(
        { ...base, status: "ACTIVE", initiatedBy: "me" },
        "me",
      ),
    ).toBe(false);
  });

  it("shows incoming banner only for receiver with incomingReminderAt", () => {
    expect(
      partnershipIncomingReminderBannerVisible(
        {
          ...base,
          status: "INVITED",
          initiatedBy: "other",
          storeUserId: "other",
          proUserId: "me",
          incomingReminderAt: "2026-12-01T12:00:00.000Z",
        },
        "me",
      ),
    ).toBe(true);
    expect(
      partnershipIncomingReminderBannerVisible(
        {
          ...base,
          status: "INVITED",
          initiatedBy: "me",
          incomingReminderAt: "2026-12-01T12:00:00.000Z",
        },
        "me",
      ),
    ).toBe(false);
    expect(
      partnershipIncomingReminderBannerVisible(
        { ...base, status: "INVITED", initiatedBy: "other" },
        "me",
      ),
    ).toBe(false);
  });

  it("pluralises days", () => {
    expect(pluralRuDays(1)).toBe("день");
    expect(pluralRuDays(2)).toBe("дня");
    expect(pluralRuDays(4)).toBe("дня");
    expect(pluralRuDays(5)).toBe("дней");
    expect(pluralRuDays(11)).toBe("дней");
    expect(pluralRuDays(21)).toBe("день");
    expect(pluralRuDays(22)).toBe("дня");
  });

  it("formats request age from sentAt", () => {
    const now = Date.parse("2026-12-03T12:00:00.000Z");
    expect(formatRequestSentAge("2026-12-03T01:00:00.000Z", now)).toBe(
      "Запрос отправлен сегодня",
    );
    expect(formatRequestSentAge("2026-12-02T11:59:00.000Z", now)).toBe(
      "Запрос отправлен 1 день назад",
    );
    expect(formatRequestSentAge("2026-11-30T12:00:00.000Z", now)).toBe(
      "Запрос отправлен 3 дня назад",
    );
    expect(formatRequestSentAge("2026-11-22T12:00:00.000Z", now)).toBe(
      "Запрос отправлен 11 дней назад",
    );
  });

  it("formats cooldown caption and nextRemindAt", () => {
    expect(reminderCooldownCaption({ sentAt: "x", canRemind: true })).toBeNull();
    expect(
      reminderCooldownCaption({
        sentAt: "x",
        canRemind: false,
        nextRemindAt: null,
      }),
    ).toBe("Лимит напоминаний исчерпан");
    const next = "2026-12-04T15:30:00.000Z";
    const caption = reminderCooldownCaption({
      sentAt: "x",
      canRemind: false,
      nextRemindAt: next,
    });
    expect(caption).toContain("Повторно напомнить можно");
    expect(caption).toContain(formatNextRemindAt(next));
  });

  it("builds success and error captions", () => {
    expect(remindSuccessCaption(true)).toContain("MAX или Telegram");
    expect(remindSuccessCaption(false)).not.toContain("MAX или Telegram");
    expect(remindSuccessCaption(false)).toContain("кабинете RemCard");

    expect(remindErrorMessage(new RemcardApiError(404, "нет"))).toBe(
      "Напоминание пока недоступно, попробуйте позже.",
    );
    expect(remindErrorMessage(new RemcardApiError(0, "Сеть"))).toContain("интернет");
    expect(
      remindErrorMessage(
        new RemcardApiError(429, "Подождите", {
          nextRemindAt: "2026-12-04T15:30:00.000Z",
        }),
      ),
    ).toContain("Повторно напомнить можно");
    expect(
      remindErrorMessage(
        new RemcardApiError(429, "Лимит", { remindCount: 3 }),
      ),
    ).toContain("Лимит напоминаний исчерпан");
    expect(remindErrorMessage(new RemcardApiError(409, "Конфликт"))).toContain(
      "Конфликт",
    );
    expect(remindErrorMessage(new RemcardApiError(403, ""))).toContain("Нет права");
  });
});
