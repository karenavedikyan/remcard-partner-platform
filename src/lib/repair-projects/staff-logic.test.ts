import { describe, expect, it } from "vitest";
import {
  repairProjectListStaffMode,
  repairProjectStaffCanCreateProjects,
  staffCandidatesForAssign,
  staffRowSubLabel,
} from "@/lib/repair-projects/staff-logic";
import { whoAccessHint } from "@/lib/repair-projects/team-logic";
import type { RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";

describe("staff-logic", () => {
  it("detects staff list mode from viewerMode", () => {
    expect(repairProjectListStaffMode({ viewerMode: "staff" })).toBe(true);
    expect(repairProjectListStaffMode({ viewerMode: "lead" })).toBe(false);
    expect(repairProjectListStaffMode(null)).toBe(false);
  });

  it("staff canCreateProjects only when viewerMode staff and flag true", () => {
    expect(
      repairProjectStaffCanCreateProjects({ viewerMode: "staff", canCreateProjects: true }),
    ).toBe(true);
    expect(
      repairProjectStaffCanCreateProjects({ viewerMode: "staff", canCreateProjects: false }),
    ).toBe(false);
    expect(repairProjectStaffCanCreateProjects({ viewerMode: "lead", canCreateProjects: true })).toBe(
      false,
    );
  });

  it("formats staff sublabel with and without role", () => {
    expect(staffRowSubLabel({ roleLabel: "Прораб" })).toBe("Прораб · сотрудник");
    expect(staffRowSubLabel({ roleLabel: null })).toBe("сотрудник");
  });

  it("excludes staff already in project team by employeePublicId only", () => {
    const staff = [
      { employeePublicId: "emp-1", name: "Анна", roleLabel: "Менеджер" },
      { employeePublicId: "emp-2", name: "Борис", roleLabel: null },
    ];
    const executors = [
      {
        employeePublicId: "emp-1",
        name: "Анна",
      },
    ] as RepairProjectTeamMemberRow[];
    expect(staffCandidatesForAssign(staff, executors)).toEqual([
      { employeePublicId: "emp-2", name: "Борис", roleLabel: null },
    ]);
  });

  it("keeps staff candidate when a link master shares the same name", () => {
    const staff = [
      { employeePublicId: "emp-2", name: "Борис", roleLabel: "Мастер" },
    ];
    const executors = [
      {
        employeePublicId: null,
        name: "Борис",
        access: "by_link",
      },
    ] as RepairProjectTeamMemberRow[];
    expect(staffCandidatesForAssign(staff, executors)).toEqual(staff);
  });

  it("whoAccessHint uses сотрудник for isStaff team rows", () => {
    const member = {
      isStaff: true,
      roleLabel: "Плиточник",
      access: "invited",
    } as RepairProjectTeamMemberRow;
    expect(whoAccessHint(member)).toBe(" · сотрудник");
  });
});