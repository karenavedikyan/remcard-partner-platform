"use client";

import { DoorDeskBulkSelect } from "./DoorDeskBulkSelect";

type Props = {
  disabled?: boolean;
  onExcel: () => void;
};

export function DoorDeskBulkDownloadSelect({ disabled, onExcel }: Props) {
  return (
    <DoorDeskBulkSelect
      testId="cd-bulk-dl"
      ariaLabel="Скачать"
      placeholder="Скачать"
      options={[{ value: "xls", label: "Список в Excel" }]}
      disabled={disabled}
      onPick={(value) => {
        if (value === "xls") onExcel();
      }}
    />
  );
}