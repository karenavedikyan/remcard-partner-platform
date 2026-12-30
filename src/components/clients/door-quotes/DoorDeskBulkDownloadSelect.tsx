"use client";

import { DoorDeskBulkSelect } from "./DoorDeskBulkSelect";

export type DoorDeskBulkDownloadPdfLabel =
  | "КП в PDF"
  | "Заявки в PDF"
  | "Задания в PDF";

type Props = {
  disabled?: boolean;
  pdfLabel: DoorDeskBulkDownloadPdfLabel;
  onExcel: () => void;
  onPdf: () => void;
};

export function DoorDeskBulkDownloadSelect({
  disabled,
  pdfLabel,
  onExcel,
  onPdf,
}: Props) {
  return (
    <DoorDeskBulkSelect
      testId="cd-bulk-dl"
      ariaLabel="Скачать"
      placeholder="Скачать"
      options={[
        { value: "xls", label: "Список в Excel" },
        { value: "pdf", label: pdfLabel },
      ]}
      disabled={disabled}
      onPick={(value) => {
        if (value === "xls") onExcel();
        if (value === "pdf") onPdf();
      }}
    />
  );
}