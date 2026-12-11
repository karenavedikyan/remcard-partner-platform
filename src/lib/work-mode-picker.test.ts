import { describe, expect, it } from "vitest";
import type { PartnerTaxonomyResponse } from "@/lib/types";
import {
  resolveCustomWorkKindId,
  workModeDraftFromServiceIds,
  workModeDraftIsValid,
  workModeDraftValidationError,
  workModeKindsSectionOpen,
  workModeServiceIdsFromDraft,
} from "./work-mode-picker";

const taxonomy: PartnerTaxonomyResponse = {
  products: [],
  services: [
    { kind: "service", id: "renovation", label: "🏠 Ремонт под ключ" },
    { kind: "service", id: "doors", label: "🚪 Двери" },
    { kind: "service", id: "tiles", label: "🧱 Плитка" },
  ],
  stages: [{ kind: "stage", id: "L1-0", label: "🔍 Диагностика" }],
};

describe("work-mode-picker validation", () => {
  it("requires at least one option", () => {
    expect(workModeDraftIsValid(workModeDraftFromServiceIds([]))).toBe(false);
    expect(workModeDraftValidationError(workModeDraftFromServiceIds([]))).toBe(
      "Выберите хотя бы один вариант.",
    );
  });

  it("requires a kind when the separate-works section is open", () => {
    const draft = workModeDraftFromServiceIds([]);
    draft.kindsOpen = true;
    expect(workModeKindsSectionOpen(draft)).toBe(true);
    expect(workModeDraftIsValid(draft)).toBe(false);
    expect(workModeDraftValidationError(draft)).toBe("Отметьте хотя бы один вид работ.");
  });

  it("persists turnkey and explicit kinds only", () => {
    const draft = workModeDraftFromServiceIds(["renovation", "doors"]);
    expect(workModeServiceIdsFromDraft(draft)).toEqual(["renovation", "doors"]);
  });

  it("resolves custom label to an existing taxonomy service", () => {
    const res = resolveCustomWorkKindId(taxonomy, "двери");
    expect(res).toEqual({ ok: true, id: "doors" });
  });
});