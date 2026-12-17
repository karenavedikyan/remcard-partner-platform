import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { TeamMode } from "@/lib/repair-projects/team-rights-logic";
import { teamModeIcon } from "@/lib/repair-projects/team-rights-logic";

type Props = {
  mode: TeamMode;
  whoLine: string;
  onOpenRights?: () => void;
  onEnableView?: () => void;
  busy?: boolean;
  settingsButton?: React.ReactNode;
  enableViewButton?: React.ReactNode;
};

export function RtStageForeignBandMarkup({
  mode,
  whoLine,
  busy,
  onOpenRights,
  onEnableView,
  settingsButton,
  enableViewButton,
}: Props) {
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
      {mode === "hidden"
        ? (enableViewButton ?? (
            <button
              type="button"
              className="btn rt-btn-sm"
              data-testid="rt-team-view-on"
              disabled={busy}
              onClick={onEnableView}
            >
              <RtIconByName name="eye" />
              Включить просмотр
            </button>
          ))
        : (settingsButton ?? (
            <button
              type="button"
              className="btn rt-btn-sm"
              data-testid="rt-stage-rights"
              disabled={busy}
              onClick={onOpenRights}
            >
              <RtIconByName name="sliders-horizontal" />
              Настройки
            </button>
          ))}
    </div>
  );
}