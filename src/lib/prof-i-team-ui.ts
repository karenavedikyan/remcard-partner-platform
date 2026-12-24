import type { ProfIActionId } from "./prof-i-permissions";
import { STAFF_RIGHT_GROUPS, type StaffRightRow } from "./prof-i-staff-rights";

export type ProfIPermissionRow = {
  id: ProfIActionId;
  group: string;
  name: string;
  hint: string;
  fresh?: boolean;
};

/** @deprecated Prefer `visibleStaffRightGroups` from `prof-i-staff-rights`. */
export const PROF_I_PERMISSION_ROWS: ProfIPermissionRow[] = STAFF_RIGHT_GROUPS.flatMap(
  ([group, rows]) =>
    rows.map((row: StaffRightRow) => ({
      id: row.id,
      group,
      name: row.label,
      hint: row.hint ?? "",
      fresh: row.fresh,
    })),
);

export const PROF_I_PERMISSION_GROUPS = STAFF_RIGHT_GROUPS.map(([title]) => title);