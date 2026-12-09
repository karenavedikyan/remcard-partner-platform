"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { copyToClipboard } from "@/components/ui/copyToClipboard";
import { buildWorkerTaskRemindMessage } from "@/lib/repair-projects/worker-public-logic";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";
import type { TeamMemberAccess } from "@/lib/repair-projects/team-types";

type Props = {
  name: string;
  access: TeamMemberAccess;
  workerPublicToken?: string | null;
  disabled?: boolean;
  onProfRemind: () => Promise<boolean>;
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
          const ok = await onProfRemind();
          if (ok) onSay(`Напоминание отправлено в бот RemCard PROF: ${name}.`);
        })()
      }
    >
      <RtIconByName name="bell" />
      <span>Напомнить</span>
    </RtButton>
  );
}