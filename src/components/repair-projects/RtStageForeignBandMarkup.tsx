import type { ReactNode } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { TeamMode } from "@/lib/repair-projects/team-rights-logic";
import { teamModeIcon } from "@/lib/repair-projects/team-rights-logic";

type Props = {
  mode: TeamMode;
  whoLine: string;
  actionButton: ReactNode;
};

export function RtStageForeignBandMarkup({ mode, whoLine, actionButton }: Props) {
  const icon = teamModeIcon(mode);
  const many = whoLine.split(",").filter(Boolean).length > 1;
  const bandClass =
    mode === "hidden" ? "is-hidden" : mode === "view" ? "is-view" : "is-edit";

  return (
    <div className={`rt-ownband ${bandClass}`} data-testid="rt-stage-foreign">
      <span className="rt-ownband-ico">
        <RtIconByName name={icon} />
      </span>
      <span className="rt-ownband-main">
        <b data-testid="rt-stage-who">Этап делает {whoLine}</b>
        <small>
          {mode === "hidden"
            ? "Просмотр отключён: видно только, кто делает этап и сколько выполнено."
            : mode === "view"
              ? "Только просмотр. Менять можно после включения в настройках проекта."
              : `Изменения включены. ${many ? "Исполнители получат" : "Исполнитель получит"} уведомление о каждом.`}
        </small>
      </span>
      {actionButton}
    </div>
  );
}