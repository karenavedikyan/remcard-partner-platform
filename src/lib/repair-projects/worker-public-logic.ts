import type { PublicWorkerSheet, PublicWorkerTask } from "@/lib/repair-projects/worker-types";

export function publicWorkerOpenTasks(tasks: PublicWorkerTask[]): PublicWorkerTask[] {
  return tasks.filter((t) => !t.done);
}

export function publicWorkerProgressPercent(tasks: PublicWorkerTask[]): number {
  if (!tasks.length) return 0;
  const done = tasks.filter((t) => t.done).length;
  return Math.round((done / tasks.length) * 100);
}

export function publicWorkerSubmitError(
  tasks: PublicWorkerTask[],
  comment: string,
): string | null {
  const left = publicWorkerOpenTasks(tasks).length;
  if (left > 0 && !comment.trim()) {
    return `Не отмечено задач: ${left}. Отметьте их или напишите ведущему, почему они не сделаны.`;
  }
  return null;
}

export function buildWorkerTaskRemindMessage(name: string, workerUrl: string): string {
  return `${name}, напоминаю: по проекту остались открытые задачи. Отметьте сделанное на вашей странице: ${workerUrl}`;
}

export function workerSheetPhase(sheet: PublicWorkerSheet): "work" | "sent" | "revoked" {
  if (sheet.phase === "sent") return "sent";
  return "work";
}