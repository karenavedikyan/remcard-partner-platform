"use client";

import type { RepairProjectMemberSees } from "@/lib/repair-projects/team-types";
import { seesFieldLabels } from "@/lib/repair-projects/sees-logic";

export type RepairProjectSeesFieldsetProps = {
  value: RepairProjectMemberSees;
  onChange: (next: RepairProjectMemberSees) => void;
  onUserEdit?: () => void;
};

export function RepairProjectSeesFieldset({
  value,
  onChange,
  onUserEdit,
}: RepairProjectSeesFieldsetProps) {
  const fields = seesFieldLabels();
  return (
    <fieldset className="rt-assign-block rt-sees" data-testid="rt-sees">
      <legend>Что видит, кроме своих задач и адреса</legend>
      <div className="rt-works">
        {fields.map(({ key, label }) => (
          <label key={key} className="rt-work">
            <input
              type="checkbox"
              name="see"
              value={key}
              checked={value[key]}
              onChange={(e) => {
                onUserEdit?.();
                onChange({ ...value, [key]: e.target.checked });
              }}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}