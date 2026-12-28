import { describe, expect, it } from "vitest";
import {
  buildPublicDoorPurchaseAnswerFormData,
  publicDoorPurchaseAnswerTermLine,
  publicDoorPurchasePositionsMeta,
  publicDoorPurchaseSellerTotal,
  publicDoorPurchaseStatusMessage,
  validatePublicDoorPurchaseAnswer,
} from "@/lib/organization-door-purchases/public-logic";

describe("organization door-purchases public logic", () => {
  const lines = [
    { k: "box", name: "Короб", unit: "шт", qty: 2 },
    { k: "hinge", name: "Петля", unit: "шт", qty: 4 },
  ];

  it("totals skip unavailable lines", () => {
    expect(
      publicDoorPurchaseSellerTotal(
        lines,
        { box: 100, hinge: 50 },
        { box: "yes", hinge: "no" },
      ),
    ).toBe(200);
  });

  it("validates invoice and prices", () => {
    const file = new File(["x"], "bill.pdf", { type: "application/pdf" });
    const bad = validatePublicDoorPurchaseAnswer({
      lines,
      drafts: [
        { k: "box", price: "", availability: "yes" },
        { k: "hinge", price: "", availability: "no" },
      ],
      term: "3 дня",
      invoice: null,
    });
    expect(bad.ok).toBe(false);
    if (bad.ok) throw new Error("expected failure");
    expect(bad.message).toMatch(/счёт/i);

    const miss = validatePublicDoorPurchaseAnswer({
      lines,
      drafts: [
        { k: "box", price: "", availability: "yes" },
        { k: "hinge", price: "", availability: "no" },
      ],
      term: "3 дня",
      invoice: file,
    });
    expect(miss.ok).toBe(false);

    const ok = validatePublicDoorPurchaseAnswer({
      lines,
      drafts: [
        { k: "box", price: "100", availability: "yes" },
        { k: "hinge", price: "", availability: "no" },
      ],
      term: "",
      invoice: file,
    });
    expect(ok.ok).toBe(true);
  });

  it("formats answer term line", () => {
    expect(publicDoorPurchaseAnswerTermLine("3 дня")).toBe("3 дня");
    expect(publicDoorPurchaseAnswerTermLine("  ")).toBe("не указан");
    expect(publicDoorPurchaseAnswerTermLine(undefined)).toBe("не указан");
  });

  it("formats header meta and status copy", () => {
    expect(publicDoorPurchasePositionsMeta(1, "Опт")).toBe("· 1 позиция · для: Опт");
    expect(publicDoorPurchasePositionsMeta(3, "")).toBe("· 3 позиции · для: не указан");
    expect(publicDoorPurchaseStatusMessage("invoiced")).toBe(
      "Ответ отправлен. Ждём оплату от покупателя.",
    );
    expect(publicDoorPurchaseStatusMessage("paid")).toBe(
      "Покупатель отметил оплату. Отгрузите товар и отметьте отгрузку.",
    );
    expect(publicDoorPurchaseStatusMessage("shipped")).toBe(
      "Отгрузка отмечена. Ждём, когда покупатель получит товар.",
    );
    expect(publicDoorPurchaseStatusMessage("received")).toBe("Покупатель получил товар.");
    expect(publicDoorPurchaseStatusMessage("off")).toBe("Заявка отменена");
  });

  it("builds multipart fields as JSON strings", () => {
    const file = new File(["%PDF"], "inv.pdf", { type: "application/pdf" });
    const fd = buildPublicDoorPurchaseAnswerFormData({
      lines,
      drafts: [
        { k: "box", price: "100", availability: "yes" },
        { k: "hinge", price: "99", availability: "no" },
      ],
      term: " 5 дней ",
      invoice: file,
    });
    expect(fd.get("term")).toBe("5 дней");
    expect(JSON.parse(String(fd.get("prices")))).toEqual({ box: 100 });
    expect(JSON.parse(String(fd.get("availability")))).toEqual({ box: "yes", hinge: "no" });
    expect(fd.get("invoice")).toBeInstanceOf(File);
  });
});