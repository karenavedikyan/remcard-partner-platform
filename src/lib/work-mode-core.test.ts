import { describe, expect, it } from "vitest";
import {
  WORK_MODE_TURNKEY,
  WORK_MODE_TURNKEY_STAGES,
  WORK_MODE_TURNKEY_WORKS,
  workModeDescribe,
  workModeEffectiveServices,
  workModeEffectiveStages,
  workModeExplicitKinds,
  workModeIdsFromSelection,
  workModeIsTurnkey,
  workModeSelectionFromIds,
} from "./work-mode-core";

describe("work-mode-core turnkey rule", () => {
  it("stores only partner choice without expanding turnkey works into persisted ids", () => {
    const stored = workModeIdsFromSelection({ turnkey: true, kinds: ["doors"] });
    expect(stored).toEqual(["renovation", "doors"]);
    expect(stored).not.toContain("tiles");
    expect(workModeExplicitKinds(stored)).toEqual(["doors"]);
  });

  it("adds turnkey works and stages when reading effective services", () => {
    const stored = ["renovation", "doors"];
    expect(workModeIsTurnkey(stored)).toBe(true);
    const services = workModeEffectiveServices(stored);
    for (const id of WORK_MODE_TURNKEY_WORKS) {
      expect(services).toContain(id);
    }
    expect(services).toContain("doors");
    expect(services).toContain(WORK_MODE_TURNKEY);
  });

  it("adds turnkey stages on read without writing them to profile selection", () => {
    const stored = ["renovation"];
    const stages = workModeEffectiveStages(stored, []);
    for (const id of WORK_MODE_TURNKEY_STAGES) {
      expect(stages).toContain(id);
    }
    expect(workModeSelectionFromIds(stored).kinds).toEqual([]);
  });

  it("keeps separate kinds-only profile untouched by turnkey expansion on save shape", () => {
    const stored = ["doors", "tiles"];
    expect(workModeIsTurnkey(stored)).toBe(false);
    expect(workModeEffectiveServices(stored)).toEqual(["doors", "tiles"]);
    expect(workModeEffectiveStages(stored, ["L1-9"])).toEqual(["L1-9"]);
  });

  it("describes turnkey and mixed selections for catalog copy", () => {
    const tk = workModeDescribe(["renovation"], () => "");
    expect(tk.short).toContain("Ремонт под ключ");
    expect(tk.format).toBe("Под ключ");

    const mixed = workModeDescribe(["renovation", "doors"], (id) =>
      id === "doors" ? "Двери" : id,
    );
    expect(mixed.extra).toContain("Двери");
  });
});