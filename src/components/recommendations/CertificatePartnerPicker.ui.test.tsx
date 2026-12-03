import { describe, expect, it } from "vitest";
import {
  CERT_PICKER_ACTION_LABEL,
  CERT_PICKER_CHIP_LABEL,
  blockedPartnerAction,
  blockedPartnerChip,
  blockedPartnerMatchesSearch,
  certPartnerDisplayName,
  certPartnerMonogram,
  isDeletedPartnerName,
  visibleBlockedPartners,
} from "@/lib/certificate-partner-picker-ui";
import type { BlockedPartner } from "@/lib/certificate-types";

const base = (over: Partial<BlockedPartner> = {}): BlockedPartner => ({
  partnerUserId: "p1",
  partnershipId: null,
  reversePartnershipId: null,
  storeName: "Магазин",
  partnerType: "STORE",
  reason: "DIRECTION_NOT_AGREED",
  nextStep: "invite_reciprocal",
  message: "msg",
  status: null,
  ...over,
});

describe("certificate-partner-picker-ui", () => {
  it("renames deleted ghosts and excludes them from the needs counter list", () => {
    expect(isDeletedPartnerName("Удалённый пользователь")).toBe(true);
    expect(isDeletedPartnerName("")).toBe(true);
    expect(certPartnerDisplayName("Удалённый пользователь")).toBe("Партнёр удалён");
    expect(certPartnerMonogram("Удалённый пользователь")).toBe("?");
    expect(
      visibleBlockedPartners([
        base({ storeName: "Удалённый пользователь", partnerUserId: "g" }),
        base({ storeName: "Живой", partnerUserId: "a" }),
      ]),
    ).toHaveLength(1);
  });

  it("maps nextStep to chip and action labels", () => {
    expect(CERT_PICKER_CHIP_LABEL[blockedPartnerChip("invite_reciprocal")]).toBe("Условий нет");
    expect(CERT_PICKER_ACTION_LABEL[blockedPartnerAction("invite_reciprocal")!]).toBe(
      "Предложить условия",
    );
    expect(CERT_PICKER_CHIP_LABEL[blockedPartnerChip("review_pending")]).toBe("Ждём ответа");
    expect(CERT_PICKER_ACTION_LABEL[blockedPartnerAction("review_pending")!]).toBe(
      "Открыть приглашение",
    );
    expect(CERT_PICKER_CHIP_LABEL[blockedPartnerChip("review_terms")]).toBe(
      "Ждёт вашего решения",
    );
    expect(CERT_PICKER_ACTION_LABEL[blockedPartnerAction("review_terms")!]).toBe(
      "Посмотреть условия",
    );
  });

  it("searches blocked rows by name and type label", () => {
    expect(blockedPartnerMatchesSearch(base(), "магазин")).toBe(true);
    expect(blockedPartnerMatchesSearch(base(), "Магаз")).toBe(true);
    expect(blockedPartnerMatchesSearch(base({ partnerType: "COMPANY" }), "компани")).toBe(true);
    expect(blockedPartnerMatchesSearch(base(), "двери")).toBe(false);
  });
});
