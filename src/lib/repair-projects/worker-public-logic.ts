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

/** Кольцо на /w: процент из бэкенда (`project.progress`). */
export function workerProgressPercent(sheet: PublicWorkerSheet): number {
  const raw = sheet.project?.progress;
  if (raw == null || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function workerIntroText(sheet: PublicWorkerSheet): string {
  const stagePart = sheet.stage?.name
    ? ` на этапе «${sheet.stage.name}»`
    : "";
  return `${sheet.lead.name} поручил вам работы${stagePart}. Регистрация не нужна: отмечайте сделанное, прикладывайте фото и пишите комментарии.`;
}

export function workerProjectStageLine(sheet: PublicWorkerSheet): string {
  if (!sheet.project) return "";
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

function commaSegments(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Заголовок героя мастера: без повтора сегментов имени и роли. */
export function workerHeroTitle(sheet: PublicWorkerSheet): string {
  const name = sheet.worker.name.trim();
  const nameParts = name ? commaSegments(name) : [];
  const titleParts = commaSegments(sheet.worker.title);
  const role = sheet.worker.roleLabel?.trim();

  const out: string[] = [];
  const seen = new Set<string>();
  const add = (piece: string) => {
    const key = piece.toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(piece);
  };

  if (nameParts.length) {
    for (const p of nameParts) add(p);
  } else if (name) {
    add(name);
  }

  const nameBlob = name.toLowerCase();
  for (const p of titleParts) {
    const key = p.toLowerCase();
    if (nameParts.some((n) => n.toLowerCase() === key)) continue;
    if (nameBlob.includes(key) && key.length >= 2) continue;
    add(p);
  }

  if (role) {
    const rk = role.toLowerCase();
    if (!seen.has(rk) && !nameBlob.includes(rk)) add(role);
  }

  return out.join(", ") || sheet.worker.title;
}

export function workerOpenedSectionVisible(sheet: PublicWorkerSheet): boolean {
  if (sheet.state !== "work") return false;
  return Boolean(sheet.opened.customer || sheet.opened.amount);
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