"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { copyToClipboard } from "@/components/ui/copyToClipboard";
import {
  buildTeamRemindFallbackClipboardText,
  teamRemindNoChannelSayName,
  teamRemindProfSentSayName,
} from "@/lib/repair-projects/team-remind-logic";
import { buildWorkerTaskRemindMessage } from "@/lib/repair-projects/worker-public-logic";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";
import type { TeamMemberAccess } from "@/lib/repair-projects/team-types";

export type TaskProfRemindResult =
  | { ok: true }
  | { ok: false; reason: "no_channel" }
  | { ok: false; reason: "error"; message: string };

type Props = {
  name: string;
  access: TeamMemberAccess;
  workerPublicToken?: string | null;
  disabled?: boolean;
  onProfRemind: () => Promise<TaskProfRemindResult>;
  onSay: (message: string) => void;
};

export function RepairProjectTaskRemindButton({
  name,
  access,
  workerPublicToken,
  disabled,
  onProfRemind,
  onSay,
}: Props) {
  const isLink = access === "by_link";

  return (
    <RtButton
      type="button"
      variant="ghost"
      className="rt-btn-sm"
      disabled={disabled}
      data-testid="rt-task-remind"
      aria-label={`Напомнить: ${name}`}
      onClick={() =>
        void (async () => {
          if (isLink) {
            if (!workerPublicToken) {
              onSay("Сначала выдайте мастеру ссылку на вкладке «Команда».");
              return;
            }
            const url = repairProjectWorkerPublicUrl(workerPublicToken);
            const text = buildWorkerTaskRemindMessage(name, url);
            const copied = (await copyToClipboard(text)) !== "error";
            if (copied) {
              onSay(
                `У ${name} нет бота RemCard PROF. Текст напоминания со ссылкой скопирован: отправьте его в мессенджере.`,
              );
            }
            return;
          }
          const result = await onProfRemind();
          if (result.ok) {
            onSay(teamRemindProfSentSayName(name));
            return;
          }
          if (result.reason === "no_channel") {
            const text = buildTeamRemindFallbackClipboardText(name, workerPublicToken);
            const copied = (await copyToClipboard(text)) !== "error";
            if (copied) {
              onSay(
                workerPublicToken
                  ? `У ${name} нет бота RemCard PROF. Текст напоминания со ссылкой скопирован: отправьте его в мессенджере.`
                  : teamRemindNoChannelSayName(name),
              );
            } else {
              onSay("Не удалось скопировать текст. Скопируйте напоминание вручную.");
            }
            return;
          }
          if (result.message) onSay(result.message);
        })()
      }
    >
      <RtIconByName name="bell" />
      <span>Напомнить</span>
    </RtButton>
  );
}