"use client";

import type { ChangeEvent, ReactNode } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

type Props = {
  label: ReactNode;
  accept?: string;
  primary?: boolean;
  testId?: string;
  className?: string;
  onPick: (file: File) => void;
};

/** Общая кнопка выбора таблицы (.xlsx / .csv) для раздела расценок. */
export function RtSpreadsheetFileButton({
  label,
  accept = ".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  primary = false,
  testId = "rt-rate-file",
  className,
  onPick,
}: Props) {
  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onPick(file);
  };

  return (
    <label className={`btn rt-btn-sm rt-file${primary ? " primary" : ""}${className ? ` ${className}` : ""}`}>
      <RtIconByName name="upload" />
      <span>{label}</span>
      <input type="file" accept={accept} data-testid={testId} hidden onChange={onChange} />
    </label>
  );
}