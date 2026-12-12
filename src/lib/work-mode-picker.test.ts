import { describe, expect, it } from "vitest";
import type { PartnerTaxonomyResponse } from "@/lib/types";
import {
  createWorkModePendingProposal,
  mergeWorkModeDraftFromServiceIds,
  resolveCustomWorkKindId,
  workModeDraftFromServiceIds,
  workModeDraftIsValid,
  workModeDraftValidationError,
  workModeKindsSectionOpen,
  workModeServiceIdsFromDraft,
  workModeServiceIdsEqual,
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

  it("counts pending proposal chip as selected kind", () => {
    const draft = workModeDraftFromServiceIds([]);
    draft.kindsOpen = true;
    const proposal = createWorkModePendingProposal("Монтаж перегородок");
    expect(proposal).not.toBeNull();
    draft.pendingProposals = [proposal!];
    draft.kinds = [proposal!.key];
    expect(workModeDraftIsValid(draft)).toBe(true);
    expect(workModeServiceIdsFromDraft(draft)).toEqual([]);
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

describe("mergeWorkModeDraftFromServiceIds", () => {
  it("keeps local UI when service ids match draft output", () => {
    const prev = workModeDraftFromServiceIds([]);
    prev.kindsOpen = true;
    prev.q = "двер";
    prev.own = "тест";
    const merged = mergeWorkModeDraftFromServiceIds(prev, []);
    expect(merged).toBe(prev);
    expect(workModeServiceIdsEqual([], [])).toBe(true);
  });

  it("preserves kindsOpen when props catch up after opening empty section", () => {
    const prev = workModeDraftFromServiceIds([]);
    prev.kindsOpen = true;
    prev.q = "плит";
    const merged = mergeWorkModeDraftFromServiceIds(prev, []);
    expect(merged.kindsOpen).toBe(true);
    expect(merged.q).toBe("плит");
    expect(workModeKindsSectionOpen(merged)).toBe(true);
  });

  it("rebuilds from props when ids differ externally", () => {
    const prev = workModeDraftFromServiceIds(["doors"]);
    prev.kindsOpen = true;
    prev.q = "old";
    const merged = mergeWorkModeDraftFromServiceIds(prev, ["renovation", "tiles"]);
    expect(workModeServiceIdsFromDraft(merged).sort()).toEqual(["renovation", "tiles"].sort());
    expect(merged.kinds).toContain("tiles");
  });
});