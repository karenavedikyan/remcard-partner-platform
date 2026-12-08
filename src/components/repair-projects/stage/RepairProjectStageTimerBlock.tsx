"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { RepairProjectRouteStage, RepairStageTimer } from "@/lib/repair-projects/detail-types";
import {
  canMutateStageExtras,
  formatTimerEnds,
  formatTimerRemaining,
} from "@/lib/repair-projects/stage-extras-logic";
import type { RepairProjectViewer } from "@/lib/repair-projects/detail-types";

type Props = {
  stage: RepairProjectRouteStage;
  timer: RepairStageTimer;
  viewer: RepairProjectViewer;
  busy?: boolean;
  onStart: () => void;
  onStop: () => void;
};

export function RepairProjectStageTimerBlock({
  stage,
  timer,
  viewer,
  busy,
  onStart,
  onStop,
}: Props) {
  const can = canMutateStageExtras(viewer, stage);
  const pauseLabel = `${timer.durationHours} ${timer.durationHours === 1 ? "час" : "ч."}`;

  if (timer.state === "over") {
    return (
      <div className="rt-timer is-over" data-testid="rt-timer">
        <RtIconByName name="circle-check" />
        <div>
          <strong>
            {timer.title} — пауза выдержана
          </strong>
          <small>
            Закончилась {formatTimerEnds(timer.endsAt)}. Можно продолжать работы.
          </small>
        </div>
        {can ? (
          <RtButton variant="default" className="rt-btn-sm" disabled={busy} onClick={onStop}>
            Убрать
          </RtButton>
        ) : null}
      </div>
    );
  }

  if (timer.state === "running") {
    return (
      <div className="rt-timer is-on" data-testid="rt-timer">
        <RtIconByName name="hourglass" />
        <div>
          <strong>
            {timer.title} — идёт, до {formatTimerEnds(timer.endsAt)}
          </strong>
          <small>
            Осталось ≈ {formatTimerRemaining(timer.endsAt)}
            {timer.warningText ? ` · ${timer.warningText}` : ""}
          </small>
        </div>
        {can ? (
          <RtButton
            variant="default"
            className="rt-btn-sm"
            data-testid="rt-timer-stop"
            disabled={busy}
            onClick={onStop}
          >
            Сбросить
          </RtButton>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rt-timer" data-testid="rt-timer">
      <RtIconByName name="timer" />
      <div>
        <strong>
          {timer.title} · {pauseLabel}
        </strong>
        <small>
          {timer.description}
          {stage.status === "todo" ? " Таймер запускается после начала этапа." : ""}
        </small>
      </div>
      {can ? (
        <RtButton
          variant="default"
          className="rt-btn-sm"
          data-testid="rt-timer-start"
          disabled={busy || stage.status === "todo"}
          onClick={onStart}
        >
          Запустить таймер
        </RtButton>
      ) : null}
    </div>
  );
}