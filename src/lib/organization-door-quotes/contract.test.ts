// @vitest-environment node
import { describe, expect, it } from "vitest";
import { assertOrganizationDoorQuoteSaveResponse } from "@/lib/organization-door-quotes/contract";

describe("organization door quotes contract", () => {
  it("accepts save response", () => {
    const res = assertOrganizationDoorQuoteSaveResponse({
      locked: false,
      item: {
        id: "dq-1",
        client: "Клиент",
        phone: "",
        title: "Двери и проёмы",
        noCalc: false,
        meta: "2 проёма",
        total: 12000,
        status: "quote",
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        author: { userId: "u1", name: "Автор" },
        responsible: null,
        docs: { kp: true, buy: false, task: false },
      },
    });
    expect(res.item.id).toBe("dq-1");
    expect(res.locked).toBe(false);
  });
});