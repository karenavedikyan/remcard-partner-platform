import { describe, expect, it } from "vitest";
import { repairProjectDeadlineLine } from "./card-copy";
import type { RepairProjectCard } from "./types";

function card(partial: Partial<RepairProjectCard>): RepairProjectCard {
  return {
    id: "p1",
    name: "Тест",
    state: "active",
    scope: "whole",
    viewerRole: "lead",
    roleLabel: "Веду весь проект",
    leadName: null,
    customerTitle: null,
    currentStage: null,
    progress: 0,
    total: null,
    totalKind: null,
    estimateRange: null,
    finishDate: null,
    finishLabel: null,
    doneAt: null,
    myMoves: 0,
    plan: 0,
    spent: 0,
    canSeeMoney: true,
    canViewQuotes: true,
    ...partial,
  };
}

describe("repairProjectDeadlineLine", () => {
  it("uses finishLabel as-is when there is no finishDate", () => {
    expect(
      repairProjectDeadlineLine(
        card({ finishLabel: "по расчёту 3–4 месяца", finishDate: null }),
      ),
    ).toBe("по расчёту 3–4 месяца");
  });

  it("prefixes formatted finishDate with до", () => {
    expect(repairProjectDeadlineLine(card({ finishDate: "2027-03-15" }))).toBe("до 15.03.2027");
  });
});
