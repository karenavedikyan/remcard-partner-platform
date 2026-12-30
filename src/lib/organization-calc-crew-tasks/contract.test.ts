import { describe, expect, it } from "vitest";
import { assertOrganizationCalcCrewTaskSaveResponse } from "@/lib/organization-calc-crew-tasks/contract";

describe("organization calc-crew-tasks contract", () => {
  it("asserts save response", () => {
    const res = assertOrganizationCalcCrewTaskSaveResponse({
      item: {
        id: "ct-1",
        quoteId: null,
        orderNo: null,
        executor: "Монтаж-Юг",
        title: "Установка дверей",
        client: "",
        place: "ул. Красная",
        context: "ул. Красная",
        works: [{ name: "Установка двери", qty: 2, unit: "шт", price: 2500 }],
        total: 5000,
        status: "work",
        archivedAt: null,
        deletedAt: null,
        purgeAt: null,
        daysLeft: null,
        token: "tok-crew-1",
        createdAt: "2026-01-01T10:00:00.000Z",
        updatedAt: "2026-01-01T10:00:00.000Z",
      },
    });
    expect(res.item.id).toBe("ct-1");
  });
});