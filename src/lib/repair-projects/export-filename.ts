import type {
  RepairProjectExportFormat,
  RepairProjectExportVersion,
} from "@/lib/repair-projects/lifecycle-types";

export function repairProjectExportVersionLabel(
  version: RepairProjectExportVersion,
  format: RepairProjectExportFormat,
): string {
  if (format === "zip") {
    return version === "full" ? "полный архив" : "архив для заказчика";
  }
  return version === "full" ? "полный отчёт" : "отчёт для заказчика";
}

/** Fallback when Content-Disposition is missing from BFF export. */
export function repairProjectExportFallbackFilename(
  projectName: string,
  version: RepairProjectExportVersion,
  format: RepairProjectExportFormat,
): string {
  const label = repairProjectExportVersionLabel(version, format);
  const ext = format === "zip" ? "zip" : "pdf";
  return `${projectName} — ${label}.${ext}`;
}