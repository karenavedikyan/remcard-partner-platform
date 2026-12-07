import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { moneyShort } from "@/lib/repair-projects/format";

type Props = {
  whoLabel: string;
  planSum: number | null;
  readOnly: boolean;
  onAssign?: () => void;
  onAddTask?: () => void;
  onAddSub?: () => void;
};

export function RepairProjectNodeBar({
  whoLabel,
  planSum,
  readOnly,
  onAssign,
  onAddTask,
  onAddSub,
}: Props) {
  return (
    <div className="row between rt-nodebar rt-step-sub">
      <strong>
        <RtIconByName name="user-round" />
        <span className="rt-step-who">{whoLabel}</span>
        {planSum != null && planSum > 0 ? (
          <span className="small">
            {" "}
            · план <b>{moneyShort(planSum)}</b>
          </span>
        ) : null}
      </strong>
      {!readOnly ? (
        <div className="row">
          {onAssign ? (
            <RtButton variant="ghost" onClick={onAssign}>
              <RtIconByName name="user-plus" />
              <span>Поручить</span>
            </RtButton>
          ) : null}
          {onAddTask ? (
            <RtButton variant="ghost" onClick={onAddTask}>
              <RtIconByName name="plus" />
              <span>Задача</span>
            </RtButton>
          ) : null}
          {onAddSub ? (
            <RtButton variant="ghost" onClick={onAddSub}>
              <RtIconByName name="git-branch" />
              <span>Подэтап</span>
            </RtButton>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}