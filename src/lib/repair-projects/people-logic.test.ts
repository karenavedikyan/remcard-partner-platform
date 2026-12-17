import { describe, expect, it } from "vitest";
import {
  personActiveNowItems,
  repairProjectCardGivenParts,
  repairProjectsShowPeopleTab,
  stagesRu,
} from "@/lib/repair-projects/people-logic";
import type { RepairProjectCard } from "@/lib/repair-projects/types";

function card(partial: Partial<RepairProjectCard>): RepairProjectCard {
  return {
    id: "p1",
    name: "Тест",
    state: "active",
    scope: "whole",
    viewerRole: "lead",
    roleLabel: "",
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
    ...partial,
  };
}

describe("people-logic", () => {
  it("repairProjectsShowPeopleTab when lead on live project", () => {
    expect(
      repairProjectsShowPeopleTab([
        card({ viewerRole: "executor" }),
        card({ viewerRole: "lead", archivedAt: null }),
      ]),
    ).toBe(true);
    expect(repairProjectsShowPeopleTab([card({ viewerRole: "lead", archivedAt: "x" })])).toBe(
      false,
    );
  });

  it("repairProjectCardGivenParts three cases", () => {
    expect(repairProjectCardGivenParts(null)).toBeNull();
    expect(repairProjectCardGivenParts({ me: 0, mix: 0, team: 0 })).toBeNull();
    expect(repairProjectCardGivenParts({ me: 2, mix: 1, team: 4 })).toEqual({
      mineN: 3,
      team: 4,
    });
    expect(repairProjectCardGivenParts({ me: 0, mix: 0, team: 2 })).toEqual({
      mineN: 0,
      team: 2,
    });
  });

  it("stagesRu pluralizes", () => {
    expect(stagesRu(1)).toBe("1 этап");
    expect(stagesRu(3)).toBe("3 этапа");
  });

  it("personActiveNowItems filters active and review", () => {
    const items = personActiveNowItems([
      {
        projectId: "p",
        projectName: "A",
        projectFinishDate: null,
        projectStagesTotal: 1,
        stageId: "1",
        stageL1Id: "L1-1",
        stageName: "Этап",
        stageIcon: "layers",
        status: "active",
        startDate: null,
        finishDate: null,
        tasks: 1,
        tasksDone: 0,
      },
      {
        projectId: "p",
        projectName: "A",
        projectFinishDate: null,
        projectStagesTotal: 1,
        stageId: "2",
        stageL1Id: "L1-2",
        stageName: "Другой",
        stageIcon: "circle",
        status: "todo",
        startDate: null,
        finishDate: null,
        tasks: 0,
        tasksDone: 0,
      },
    ]);
    expect(items).toHaveLength(1);
  });
});