import { describe, expect, it } from "vitest";
import {
  DETAIL_FIXTURE_FOREIGN_EDIT,
  DETAIL_FIXTURE_FOREIGN_HIDDEN,
  DETAIL_FIXTURE_FOREIGN_VIEW,
} from "@/lib/repair-projects/detail-fixtures";
import {
  projectTeamMode,
  resolvedTeamRights,
  stageTeamHidden,
  stageViewOnly,
  TEAM_MODE,
} from "@/lib/repair-projects/team-rights-logic";
import { stageForeign } from "@/lib/repair-projects/ownership";

const stage = DETAIL_FIXTURE_FOREIGN_VIEW.r.stages[0]!;
const viewer = DETAIL_FIXTURE_FOREIGN_VIEW.viewer;
const leadId = DETAIL_FIXTURE_FOREIGN_VIEW.r.members.find((m) => m.role === "lead")!.id;

describe("team-rights-logic", () => {
  it("defaults lead team rights to view on, edit off", () => {
    expect(resolvedTeamRights({ teamRights: null }, true)).toEqual({ view: true, edit: false });
  });

  it("maps project team modes", () => {
    expect(projectTeamMode({ view: true, edit: false }, true)).toBe("view");
    expect(projectTeamMode({ view: true, edit: true }, true)).toBe("edit");
    expect(projectTeamMode({ view: false, edit: false }, true)).toBe("hidden");
    expect(TEAM_MODE.hidden[1]).toBe("просмотр отключён");
  });

  it("detects foreign stage view and hidden", () => {
    expect(stageForeign(viewer, stage, leadId)).toBe(true);
    const viewRights = resolvedTeamRights(DETAIL_FIXTURE_FOREIGN_VIEW.r, true)!;
  expect(stageViewOnly(viewer, stage, leadId, viewRights)).toBe(true);
  expect(stageTeamHidden(viewer, stage, leadId, viewRights)).toBe(false);

    const hiddenRights = resolvedTeamRights(DETAIL_FIXTURE_FOREIGN_HIDDEN.r, true)!;
    expect(stageTeamHidden(viewer, stage, leadId, hiddenRights)).toBe(true);

    const editRights = resolvedTeamRights(DETAIL_FIXTURE_FOREIGN_EDIT.r, true)!;
    expect(stageViewOnly(viewer, stage, leadId, editRights)).toBe(false);
  });
});