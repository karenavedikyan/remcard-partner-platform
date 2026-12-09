import { describe, expect, it } from "vitest";
import {
  buildPublicMaterialReplyBody,
  compareReplies,
  formatDeclinedMaterialReplyLine,
  materialRequestRepliesTabLabel,
  replyCheapest,
} from "@/lib/repair-projects/material-reply-logic";
import type { MaterialRequestReplyDto } from "@/lib/repair-projects/purchase-types";

function reply(partial: Partial<MaterialRequestReplyDto>): MaterialRequestReplyDto {
  return {
    id: partial.id ?? "r1",
    sellerName: partial.sellerName ?? "A",
    via: partial.via ?? "link",
    lines: partial.lines ?? [],
    deliveryRub: partial.deliveryRub ?? 0,
    readyDays: partial.readyDays ?? 1,
    note: partial.note ?? null,
    declined: partial.declined ?? false,
    declineReason: partial.declineReason ?? null,
    createdAt: partial.createdAt ?? "2026-01-01T12:00:00.000Z",
    totals: partial.totals ?? {
      goods: 100,
      delivery: 0,
      total: 100,
      inStock: 1,
      positions: 1,
    },
  };
}

describe("materialRequestRepliesTabLabel", () => {
  it("counts priced replies and shows declines separately", () => {
    const list = [
      reply({ id: "a", declined: true, sellerName: "Стройбаза", declineReason: "Нет склада" }),
      reply({ id: "b" }),
    ];
    expect(materialRequestRepliesTabLabel(list)).toBe("Ответы · 1 · + отказов: 1");
  });
});

describe("formatDeclinedMaterialReplyLine", () => {
  it("formats compact decline row", () => {
    expect(
      formatDeclinedMaterialReplyLine(
        reply({ sellerName: "Стройбаза", declined: true, declineReason: "Нет на складе" }),
      ),
    ).toBe("Стройбаза — отказ: Нет на складе");
  });
});

describe("compareReplies", () => {
  it("skips declined", () => {
    const list = [
      reply({ id: "a", declined: true }),
      reply({ id: "b", totals: { goods: 200, delivery: 0, total: 200, inStock: 1, positions: 1 } }),
    ];
    expect(compareReplies(list).map((r) => r.id)).toEqual(["b"]);
  });
});

describe("replyCheapest", () => {
  it("picks min total", () => {
    const list = [
      reply({ id: "a", totals: { goods: 300, delivery: 0, total: 300, inStock: 1, positions: 1 } }),
      reply({ id: "b", totals: { goods: 200, delivery: 0, total: 200, inStock: 1, positions: 1 } }),
    ];
    expect(replyCheapest(compareReplies(list))?.id).toBe("b");
  });
});

describe("buildPublicMaterialReplyBody", () => {
  it("matches backend decline shape", () => {
    expect(
      buildPublicMaterialReplyBody({
        sellerName: " Стройбаза ",
        via: "link",
        decline: true,
        declineReason: "Нет на складе",
        lines: [],
        delivery: "",
        days: "0",
        note: "",
        fulfillment: "delivery",
      }),
    ).toEqual({
      sellerName: "Стройбаза",
      via: "link",
      decline: true,
      reason: "Нет на складе",
    });
  });

  it("matches backend lines shape from integration test", () => {
    const body = buildPublicMaterialReplyBody({
      sellerName: "Стройбаза Южная",
      via: "link",
      decline: false,
      declineReason: "",
      lines: [{ key: "memo:1", price: "120", stock: "yes", sub: "" }],
      delivery: "500",
      days: "2",
      note: " До обеда ",
      fulfillment: "delivery",
    });
    expect(body).toEqual({
      sellerName: "Стройбаза Южная",
      via: "link",
      lines: [{ key: "memo:1", price: 120, stock: "yes", sub: null }],
      delivery: 500,
      deliveryRub: 500,
      days: 2,
      note: "До обеда",
    });
  });
});