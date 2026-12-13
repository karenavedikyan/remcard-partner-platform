import { describe, expect, it } from "vitest";
import { partnerTaxonomyResponseFromContract } from "@/test-data/repair-path/partner-taxonomy-fixture";
import { validateTaxonomyDecisionForm, taxonomyDecisionSummary } from "./decision";

const taxonomy = partnerTaxonomyResponseFromContract();

describe("admin taxonomy decision validation", () => {
  it("rejects empty reject reason", () => {
    const res = validateTaxonomyDecisionForm({
      mode: "reject",
      kind: "SERVICE",
      originalName: "тест",
      catalogName: "",
      stageId: "",
      rejectReason: "   ",
      taxonomy,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.field).toBe("rejectReason");
      expect(res.message).toContain("причину отказа");
    }
  });

  it("requires catalog name length on add", () => {
    const res = validateTaxonomyDecisionForm({
      mode: "add",
      kind: "SERVICE",
      originalName: "тест",
      catalogName: "a",
      stageId: "L1-5",
      rejectReason: "",
      taxonomy,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.message).toContain("2 до 80");
  });

  it("requires stage on add when no catalog twin", () => {
    const res = validateTaxonomyDecisionForm({
      mode: "add",
      kind: "SERVICE",
      originalName: "уникальная услуга",
      catalogName: "уникальная услуга",
      stageId: "",
      rejectReason: "",
      taxonomy,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.field).toBe("stageId");
      expect(res.message).toContain("этап");
    }
  });

  it("skips stage when catalog twin exists", () => {
    const electrical = taxonomy.services.find((s) => s.id === "electrical");
    expect(electrical).toBeTruthy();
    const res = validateTaxonomyDecisionForm({
      mode: "add",
      kind: "SERVICE",
      originalName: "своя электрика",
      catalogName: electrical!.label,
      stageId: "",
      rejectReason: "",
      taxonomy,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.twin?.id).toBe("electrical");
      expect(res.stageId).toBeNull();
    }
  });

  it("accepts reject with reason", () => {
    const res = validateTaxonomyDecisionForm({
      mode: "reject",
      kind: "STAGE",
      originalName: "",
      catalogName: "",
      stageId: "",
      rejectReason: "Это не вид работ",
      taxonomy,
    });
    expect(res.ok).toBe(true);
  });

  it("accepts add with name and stage", () => {
    const res = validateTaxonomyDecisionForm({
      mode: "add",
      kind: "SERVICE",
      originalName: "Умный дом",
      catalogName: "Умный дом",
      stageId: "L1-7",
      rejectReason: "",
      taxonomy,
    });
    expect(res.ok).toBe(true);
  });

  it("summary mentions twin label from catalog, not similar strings", () => {
    const electrical = taxonomy.services.find((s) => s.id === "electrical")!.label;
    const text = taxonomyDecisionSummary({
      originalName: "своя электрика",
      catalogName: electrical,
      kind: "SERVICE",
      taxonomy,
      similarLabels: ["Другая похожая строка"],
    });
    expect(text).toContain(electrical);
    expect(text).not.toContain("Другая похожая строка");
  });
});