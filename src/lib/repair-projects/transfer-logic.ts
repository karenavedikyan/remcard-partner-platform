import { repairProjectCabinetUrl } from "@/lib/repair-projects/cabinet-origin";
import type {
  RepairProjectRoute,
  RepairProjectViewer,
} from "@/lib/repair-projects/detail-types";
import type { RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";
import {
  REPAIR_PROJECT_IMPORT_MAX_BYTES,
  type RepairProjectTransferLinkState,
} from "@/lib/repair-projects/transfer-types";

export function repairProjectTransferUrl(token: string): string {
  return repairProjectCabinetUrl(`/projects?transfer=${encodeURIComponent(token)}`);
}

export function repairProjectXferMateCandidates(
  r: RepairProjectRoute,
  viewer: RepairProjectViewer,
): RepairProjectTeamMemberRow[] {
  const rows: RepairProjectTeamMemberRow[] = r.team?.members?.length
    ? r.team.members
    : (r.members ?? []).map((m) => ({
        id: m.id,
        userId: m.userId ?? null,
        role: m.role === "lead" ? "lead" : m.role === "observer" ? "observer" : "executor",
        status: "active",
        name: m.displayName ?? "Участник",
        roleLabel: m.roleLabel ?? null,
        scopeLabel: m.scopeLabel ?? "",
        scopeStageL1Ids: m.scopeStageL1Ids ?? [],
        access:
          m.access === "leads"
            ? "leads"
            : m.access === "in_remcard" || m.access === "В RemCard"
              ? "in_remcard"
              : "invited",
        accessLabel: m.accessLabel ?? "",
        personKey: m.id,
      }));
  return rows.filter(
    (m) =>
      m.role !== "lead" &&
      m.status === "active" &&
      m.access === "in_remcard" &&
      m.userId &&
      m.userId !== viewer.userId,
  );
}

export function repairProjectImportTooLargeMessage(): string {
  return "Файл больше 50 МБ.";
}

export function repairProjectImportErrorMessage(code: string | undefined, fallback: string): string {
  switch (code) {
    case "import_too_large":
      return repairProjectImportTooLargeMessage();
    case "import_not_zip":
      return "Это не ZIP-архив. Выберите файл, скачанный через «Скачать проект».";
    case "import_no_project_json":
      return "В архиве нет данных проекта. Скачайте проект заново в версии «Полная».";
    case "import_customer_version":
      return "Это версия «Для заказчика». Загрузить можно только версию «Полная».";
    case "import_unsupported_version":
      return "Архив скачан в старом формате. Скачайте проект заново и повторите.";
    case "import_invalid":
      return "Не получилось прочитать архив. Скачайте проект заново и повторите.";
    default:
      return fallback ?? "";
  }
}

export function repairProjectTransferLinkInvalidMessage(
  state: RepairProjectTransferLinkState | "not_found" | "transfer_wrong_partner_type",
): string {
  switch (state) {
    case "expired":
      return "Срок ссылки истёк. Попросите ведущего создать новую.";
    case "used":
      return "По этой ссылке проект уже приняли.";
    case "cancelled":
      return "Ведущий отменил передачу.";
    case "own":
      return "Это ваш проект. Отправьте ссылку специалисту, которому передаёте проект.";
    case "transfer_wrong_partner_type":
      return "Принять проект может специалист или компания RemCard.";
    case "not_found":
      return "Ссылка не найдена. Попросите ведущего создать новую.";
    default:
      return "Ссылка недействительна.";
  }
}

export function repairProjectImportFileTooLarge(file: File): boolean {
  return file.size > REPAIR_PROJECT_IMPORT_MAX_BYTES;
}

export function formatRepairProjectImportFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} МБ`;
}