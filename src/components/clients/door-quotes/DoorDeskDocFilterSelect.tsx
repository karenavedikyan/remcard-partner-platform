"use client";

import {
  DOOR_DESK_DOC_FILTER_OPTIONS,
  type DoorDeskDocFilterValue,
} from "@/lib/organization-door-quotes/desk-doc-filter";
import { DoorDeskListFilterSelect } from "./DoorDeskListFilterSelect";

type Props = {
  value: DoorDeskDocFilterValue;
  onChange: (value: DoorDeskDocFilterValue) => void;
};

export function DoorDeskDocFilterSelect({ value, onChange }: Props) {
  return (
    <DoorDeskListFilterSelect
      value={value}
      options={DOOR_DESK_DOC_FILTER_OPTIONS}
      onChange={onChange}
      ariaLabel="Документы"
      testId="cd-f-doc"
    />
  );
}