// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  draftRowBodyText,
  draftRowOfferSuffix,
  draftRowWorkerLinksSuffix,
} from "@/lib/repair-projects/draft-row-logic";

describe("draft-row-logic", () => {
  it("formats offer suffix only when offer number present", () => {
    expect(draftRowOfferSuffix({ offerId: null, offerNumber: null })).toBe("");
    expect(draftRowOfferSuffix({ offerId: "o1", offerNumber: "12", offerStatus: "sent" })).toBe(
      " · КП № 12, отправлено на согласование",
    );
  });

  it("formats worker links suffix", () => {
    expect(draftRowWorkerLinksSuffix(0)).toBe("");
    expect(draftRowWorkerLinksSuffix(2)).toBe(" · ссылки мастерам: 2");
  });

  it("builds body without offer and with links", () => {
    const text = draftRowBodyText({
      id: "d1",
      title: "Тест",
      offerId: null,
      wizard: { step: 3 },
      updatedAt: "",
      workerLinks: 1,
    });
    expect(text).toBe(
      "не завершён · ссылки мастерам: 1. Продолжите с шага «Мои этапы».",
    );
  });
});