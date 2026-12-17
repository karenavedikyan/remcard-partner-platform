"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtPill } from "@/components/repair-projects/RtPill";
import type { TeamRights } from "@/lib/repair-projects/detail-types";

type Props = {
  downloadForWorkers: boolean;
  teamRights: TeamRights | null;
  busy?: boolean;
  onToggleDownload: () => void;
  onToggleTeamView: () => void;
  onToggleTeamEdit: () => void;
};

function yesNo(on: boolean) {
  return <RtPill tone={on ? "good" : ""}>{on ? "Да" : "Нет"}</RtPill>;
}

export function RepairProjectLifecycleRightsPanel({
  downloadForWorkers,
  teamRights,
  busy,
  onToggleDownload,
  onToggleTeamView,
  onToggleTeamEdit,
}: Props) {
  const executorDownload = downloadForWorkers;
  const view = teamRights?.view ?? true;
  const edit = teamRights?.edit ?? false;

  const RIGHTS_ROWS: Array<[label: string, lead: boolean, executor: boolean, customer: boolean]> =
    [
      ["Архивировать, удалить, восстановить проект", true, false, false],
      ["Скачать «Для заказчика»", true, false, false],
      ["Скачать «Полную» версию", true, false, false],
      ["Видеть журнал действий", true, false, false],
      ["Видеть работу исполнителей, которых добавил", view, false, false],
      ["Менять этапы, порученные исполнителям", edit && view, true, false],
    ];

  return (
    <section className="panel stack" data-testid="rt-rights">
      <div className="row between">
        <h3>Права на проект</h3>
      </div>
      <div className="rt-rights">
        <div className="rt-rights-h">
          <span />
          <b>Ведущий</b>
          <b>Исполнитель</b>
          <b>Заказчик</b>
        </div>
        {RIGHTS_ROWS.map(([label, lead, executor, customer]) => {
          const exec =
            label === "Скачать «Для заказчика»" ? executorDownload : executor;
          return (
            <div key={label} className="rt-rights-r">
              <span>{label}</span>
              {yesNo(lead)}
              {yesNo(exec)}
              {yesNo(customer)}
            </div>
          );
        })}
      </div>
      <div className="rt-row" data-testid="rt-dl-allow">
        <div className="rt-row-main">
          <strong>Исполнителям можно скачивать проект</strong>
          <small>
            {downloadForWorkers
              ? "Разрешено: версия «Для заказчика» по их части. Отключить можно в любой момент."
              : "Запрещено: кнопка «Скачать проект» у исполнителей скрыта."}
          </small>
        </div>
        <RtPill tone={downloadForWorkers ? "good" : ""}>
          {downloadForWorkers ? "Разрешено" : "Запрещено"}
        </RtPill>
        <RtButton type="button" className="rt-btn-sm" disabled={busy} onClick={onToggleDownload}>
          {downloadForWorkers ? "Запретить" : "Разрешить"}
        </RtButton>
      </div>
      <div className="rt-row" data-testid="rt-team-view">
        <div className="rt-row-main">
          <strong>Вы видите работу исполнителей</strong>
          <small>
            {!view
              ? "Отключено: в порученных этапах видно только, кто делает и сколько выполнено."
              : "Включено: вы создали проект и открываете этапы тех, кого добавили, — задачи, фото, покупки и расходы."}
          </small>
        </div>
        <RtPill tone={view ? "good" : ""}>{view ? "Включено" : "Отключено"}</RtPill>
        <RtButton
          type="button"
          className="rt-btn-sm"
          disabled={busy}
          data-testid="rt-team-view-toggle"
          onClick={onToggleTeamView}
        >
          {view ? "Отключить" : "Включить"}
        </RtButton>
      </div>
      {view ? (
        <div className="rt-row" data-testid="rt-team-edit">
          <div className="rt-row-main">
            <strong>Вы можете менять этапы исполнителей</strong>
            <small>
              {edit
                ? "Включено: вы меняете порученные этапы. О каждом изменении исполнитель получает уведомление."
                : "Выключено: порученные этапы открываются только для просмотра, случайно ничего не изменить."}
            </small>
          </div>
          <RtPill tone={edit ? "good" : ""}>{edit ? "Включено" : "Выключено"}</RtPill>
          <RtButton
            type="button"
            className="rt-btn-sm"
            disabled={busy}
            data-testid="rt-team-edit-toggle"
            onClick={onToggleTeamEdit}
          >
            {edit ? "Выключить" : "Включить"}
          </RtButton>
        </div>
      ) : null}
      <small className="muted">
        Архивирует, удаляет и выгружает полную версию только ведущий проекта. Скачивание версии «Для
        заказчика» исполнителям разрешает и отзывает он же.
      </small>
    </section>
  );
}