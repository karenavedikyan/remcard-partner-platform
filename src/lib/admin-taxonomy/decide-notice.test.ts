import { describe, expect, it } from "vitest";
import { adminTaxonomyDecideNotice } from "./decide-notice";

const baseProposal = {
  originalName: "монтаж перегородок",
  authors: [{ userId: "u1", name: "Иван", partnerType: "MASTER", city: null }],
};

describe("adminTaxonomyDecideNotice", () => {
  it("reject notice matches prototype wording", () => {
    const text = adminTaxonomyDecideNotice(
      baseProposal,
      { ok: true, status: "rejected", finalName: null, stageId: null, mergedInto: null },
      "",
    );
    expect(text).toContain("отклонён");
    expect(text).toContain("Партнёр получил уведомление с причиной");
  });

  it("merged notice uses mergedInto label", () => {
    const text = adminTaxonomyDecideNotice(
      baseProposal,
      {
        ok: true,
        status: "merged",
        finalName: "Монтаж перегородок ГКЛ",
        stageId: null,
        mergedInto: { kind: "SERVICE", id: "gkl", label: "Монтаж перегородок ГКЛ" },
      },
      "",
    );
    expect(text).toContain("Дубль:");
    expect(text).toContain("Монтаж перегородок ГКЛ");
  });

  it("approved notice includes stage label", () => {
    const text = adminTaxonomyDecideNotice(
      baseProposal,
      { ok: true, status: "approved", finalName: "монтаж перегородок", stageId: "L1-5", mergedInto: null },
      "5 · Подготовка",
    );
    expect(text).toContain("добавлен в общий список");
    expect(text).toContain("5 · Подготовка");
  });
});