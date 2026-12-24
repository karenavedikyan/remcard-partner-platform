"use client";

import {
  actionIdsFromFlags,
  flagsFromActionIds,
  toggleActionInSet,
  type ProfIActionId,
  type ProfIPermissionFlags,
} from "@/lib/prof-i-permissions";
import {
  type StaffRightsEmployer,
  visibleStaffRightGroups,
} from "@/lib/prof-i-staff-rights";
import styles from "./ProfileTeamPermissions.module.css";

type Props = {
  value: ProfIPermissionFlags;
  onChange: (next: ProfIPermissionFlags) => void;
  disabled?: boolean;
  idPrefix?: string;
  /** `store` hides project rights (prototype `staff-rights.js`). */
  employer?: StaffRightsEmployer;
};

export function ProfileTeamPermissionMatrix({
  value,
  onChange,
  disabled,
  idPrefix = "perm",
  employer = "company",
}: Props) {
  const actionIds = actionIdsFromFlags(value);
  const groups = visibleStaffRightGroups(employer);

  function setActionIds(next: ProfIActionId[]) {
    onChange(flagsFromActionIds(next));
  }

  return (
    <div data-testid="team-permission-matrix">
      {groups.map(([group, rows]) => (
        <section key={group} className={styles.permGroup}>
          <h4>{group}</h4>
          {rows.map((perm) => {
            const checked = actionIds.includes(perm.id);
            const inputId = `${idPrefix}-${perm.id}`;
            return (
              <label key={perm.id} className={styles.permRow} htmlFor={inputId}>
                <input
                  id={inputId}
                  type="checkbox"
                  data-testid={`staff-right-${perm.id}`}
                  checked={checked}
                  disabled={disabled}
                  onChange={(e) =>
                    setActionIds(toggleActionInSet(actionIds, perm.id, e.target.checked))
                  }
                />
                <span>
                  <strong>
                    {perm.label}
                    {perm.fresh ? <span className={styles.freshTag}>Новое</span> : null}
                  </strong>
                  {perm.hint ? <small>{perm.hint}</small> : null}
                </span>
              </label>
            );
          })}
        </section>
      ))}
    </div>
  );
}