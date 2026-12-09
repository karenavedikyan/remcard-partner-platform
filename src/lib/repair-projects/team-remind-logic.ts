import { buildWorkerTaskRemindMessage } from "@/lib/repair-projects/worker-public-logic";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";

export const REPAIR_TEAM_REMIND_NO_CHANNEL = "repair_team_remind_no_channel";

export function teamRemindNoChannelSayName(name: string): string {
  return `У ${name} нет бота RemCard PROF. Текст напоминания скопирован: отправьте его в мессенджере.`;
}

export function teamRemindProfSentSayName(name: string): string {
  return `Напоминание отправлено в бот RemCard PROF: ${name}.`;
}

/** Текст для ручной отправки, если бот PROF недоступен (503). */
export function buildTeamRemindFallbackClipboardText(
  name: string,
  workerPublicToken?: string | null,
): string {
  if (workerPublicToken?.trim()) {
    return buildWorkerTaskRemindMessage(name, repairProjectWorkerPublicUrl(workerPublicToken.trim()));
  }
  return `${name}, напоминаю: по проекту остались открытые задачи. Откройте раздел «Проекты» в кабинете RemCard.`;
}