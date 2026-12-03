import { afterEach, describe, expect, it } from "vitest";
import {
  buildPartnershipInviteShareText,
  partnershipInvitePartnersUrl,
  resolvePartnershipInviteCabinetUrl,
} from "./invite-share-text";

describe("buildPartnershipInviteShareText", () => {
  const prevAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  afterEach(() => {
    if (prevAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = prevAppUrl;
  });

  it("builds text with partner name, percents, validity, and cabinet link", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://prof.example";
    const text = buildPartnershipInviteShareText({
      partnerName: "Опт Групп",
      inviterName: "Студия дверей",
      terms: [
        { category: "doors", storePercent: 12, isExcluded: false },
        { category: "flooring", storePercent: 8, isExcluded: true },
        { category: "handles", categoryLabel: "Фурнитура", storePercent: 5 },
      ],
      restrictions: { validityDays: 30, purchaseLimit: 4 },
      note: "Ждём ответа на этой неделе",
      cabinetUrl: "https://prof.example/partners?invite=abc",
    });

    expect(text).toBe(
      [
        "Здравствуйте, Опт Групп! Студия дверей приглашает вас к сотрудничеству в RemCard.",
        [
          "Предлагаю такие условия за рекомендации:",
          "Двери: 12%",
          "Фурнитура: 5%",
          "Срок скидки: 30 дн. Покупок: 4.",
        ].join("\n"),
        "Ждём ответа на этой неделе",
        "Приглашение уже ждёт вас в кабинете: войдите в RemCard и откройте раздел «Партнёры» → «Входящие». Повторная регистрация не нужна.",
        "https://prof.example/partners?invite=abc",
      ].join("\n\n"),
    );
    expect(text).not.toContain("flooring");
    expect(text).not.toContain("демо");
  });

  it("falls back to partners section and discuss-terms when rates are absent", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://prof.example";
    const text = buildPartnershipInviteShareText({
      partnerName: "Дизайнер Ирина",
      inviterName: "Мы",
      terms: [],
      note: null,
      cabinetUrl: "  ",
    });

    expect(text).toContain("Предлагаю обсудить условия сотрудничества.");
    expect(text).toContain(partnershipInvitePartnersUrl());
    expect(resolvePartnershipInviteCabinetUrl(undefined)).toBe(
      "https://prof.example/partners",
    );
    expect(text.endsWith("https://prof.example/partners")).toBe(true);
  });
});
