import { describe, expect, it } from "vitest";
import {
  personActiveNowItems,
  personListSubtitle,
  personRowIsFree,
  personStatePill,
  repairProjectCardGivenParts,
  repairProjectsShowPeopleTab,
  stagesRu,
} from "@/lib/repair-projects/people-logic";
import type { RepairProjectPersonRow } from "@/lib/repair-projects/people-types";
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

function personRow(partial: Partial<RepairProjectPersonRow>): RepairProjectPersonRow {
  return {
    key: "p1",
    isMe: false,
    isStaff: false,
    name: "Тест",
    roleLabel: "электрик",
    hasAccount: true,
    load: {
      projects: 0,
      stages: 0,
      active: 0,
      todo: 0,
      done: 0,
      tasks: 0,
      left: 0,
    },
    items: [],
    ...partial,
  };
}

describe("people-logic", () => {
  it("personListSubtitle for staff and executor", () => {
    expect(
      personListSubtitle(personRow({ isStaff: true, roleLabel: "менеджер по работе с клиентами" })),
    ).toBe("Менеджер по работе с клиентами · ваш сотрудник");
    expect(personListSubtitle(personRow({ hasAccount: false }))).toBe("Электрик · по ссылке");
  });

  it("personRowIsFree only when no stages and not staff", () => {
    expect(personRowIsFree(personRow({}))).toBe(true);
    expect(personRowIsFree(personRow({ isStaff: true }))).toBe(false);
    expect(personRowIsFree(personRow({ load: { ...personRow({}).load, stages: 1 } }))).toBe(false);
  });

  it("personStatePill returns Не начато for zero load", () => {
    expect(personStatePill(personRow({}).load)).toEqual({ label: "Не начато", tone: "" });
  });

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