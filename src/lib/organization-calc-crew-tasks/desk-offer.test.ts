import { describe, expect, it } from "vitest";
import { buildCalcCrewTaskDeskOfferPayload } from "@/lib/organization-calc-crew-tasks/desk-offer";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";

const baseItem = (): OrganizationCalcCrewTaskListItem => ({
  id: "ct-1",
  quoteId: null,
  orderNo: null,
  executor: "Бригада",
  title: "Монтаж",
  client: "Иван",
  place: "Краснодар",
  context: "Краснодар",
  works: [{ name: "Работа", qty: 2, unit: "шт", price: 100 }],
  total: 200,
  status: "new",
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
  token: null,
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T10:00:00.000Z",
});

describe("buildCalcCrewTaskDeskOfferPayload", () => {
  it("builds crew_task document payload", () => {
    const payload = buildCalcCrewTaskDeskOfferPayload(baseItem(), "3 проёма");
    expect(payload.doc).toBe("crew_task");
    expect(payload.crewTaskExecutor).toBe("Бригада");
    expect(payload.services?.rows).toHaveLength(1);
    expect(payload.grandTotal).toBe(200);
  });
});