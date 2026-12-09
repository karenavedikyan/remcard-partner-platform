import { formatIsoDateRu } from "@/lib/repair-projects/format";
import type { PublicWorkerSheet, PublicWorkerSheetTask } from "@/lib/repair-projects/worker-types";

function shortRuDayMonth(iso: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (m) return `${m[3]}.${m[2]}.`;
  const ru = formatIsoDateRu(iso);
  if (!ru) return null;
  const parts = ru.split(".");
  return parts.length >= 2 ? `${parts[0]}.${parts[1]}.` : ru;
}

export function workerTaskDueLabel(dueDate: string | null): string {
  if (!dueDate) return "";
  const short = shortRuDayMonth(dueDate);
  return short ? `до ${short}` : dueDate;
}

export function workerStageDueLabel(deadline: string | null): string {
  if (!deadline) return "";
  const short = shortRuDayMonth(deadline);
  const ru = formatIsoDateRu(deadline);
  return ru ? `срок до ${ru}` : short ? `срок до ${short}` : `срок до ${deadline}`;
}

export function workerProgressPercent(sheet: PublicWorkerSheet): number {
  const { total, done } = sheet.progress;
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

export function workerIntroText(sheet: PublicWorkerSheet): string {
  const stagePart = sheet.stage?.name
    ? ` на этапе «${sheet.stage.name}»`
    : "";
  return `${sheet.lead.name} поручил вам работы${stagePart}. Регистрация не нужна: отмечайте сделанное, прикладывайте фото и пишите комментарии.`;
}

export function workerProjectStageLine(sheet: PublicWorkerSheet): string {
  const parts = [sheet.project.name || sheet.project.title];
  if (sheet.stage?.name) parts.push(`этап «${sheet.stage.name}»`);
  const due = workerStageDueLabel(sheet.stage?.deadline ?? null);
  if (due) parts.push(due);
  return parts.join(" · ");
}

export function workerOpenTasks(tasks: PublicWorkerSheetTask[]): PublicWorkerSheetTask[] {
  return tasks.filter((t) => !t.done && !t.skipped);
}

export function publicWorkerSubmitError(
  sheet: PublicWorkerSheet,
  comment: string,
): string | null {
  const open = sheet.progress.open;
  if (open > 0 && !comment.trim()) {
    return `Не отмечено задач: ${open}. Отметьте их или напишите ведущему, почему они не сделаны.`;
  }
  return null;
}

/** Заголовок героя мастера: без повтора роли («Имя, роль, Роль» → «Имя, роль»). */
export function workerHeroTitle(sheet: PublicWorkerSheet): string {
  const name = sheet.worker.name.trim();
  const parts = sheet.worker.title
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const unique: string[] = [];
  for (const p of parts) {
    const low = p.toLowerCase();
    if (!unique.some((u) => u.toLowerCase() === low)) unique.push(p);
  }
  if (name) {
    const nameLow = name.toLowerCase();
    const rest = unique.filter((p) => p.toLowerCase() !== nameLow);
    return rest.length ? `${name}, ${rest.join(", ")}` : name;
  }
  return unique.join(", ") || sheet.worker.title;
}

export function buildWorkerTaskRemindMessage(name: string, workerPageUrl: string): string {
  return `${name}, напоминаю: по проекту остались открытые задачи. Отметьте сделанное на вашей странице: ${workerPageUrl}`;
}

export function workerPageUrlFromToken(publicToken: string): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "";
  return `${origin}/w/${encodeURIComponent(publicToken)}`;
}