import type { RepairProjectStaffRow } from "@/lib/repair-projects/staff-types";
import type { RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";

export function repairProjectListStaffMode(
  data: Pick<RepairProjectListResponse, "viewerMode"> | null | undefined,
): boolean {
  return data?.viewerMode === "staff";
}

export function repairProjectStaffCanCreateProjects(
  data: Pick<RepairProjectListResponse, "viewerMode" | "canCreateProjects"> | null | undefined,
): boolean {
  return repairProjectListStaffMode(data) && data?.canCreateProjects === true;
}

/** Подпись «{должность} · сотрудник» в списках сотрудников и в «Кто делает». */
export function repairProjectStaffSubLabel(roleLabel?: string | null): string {
  const role = roleLabel?.trim();
  return role ? `${role} · сотрудник` : "сотрудник";
}

export function staffRowSubLabel(row: Pick<RepairProjectStaffRow, "roleLabel">): string {
  return repairProjectStaffSubLabel(row.roleLabel);
}

export function staffCandidatesForAssign(
  staff: RepairProjectStaffRow[],
  executors: RepairProjectTeamMemberRow[],
): RepairProjectStaffRow[] {
  const takenIds = new Set(
    executors
      .map((m) => m.employeePublicId)
      .filter((id): id is string => typeof id === "string" && id.length > 0),
  );
  return staff.filter((row) => !takenIds.has(row.employeePublicId));
}