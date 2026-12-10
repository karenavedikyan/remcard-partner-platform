"use client";

import { RtButton } from "@/components/repair-projects/RtButton";
import { RtPill } from "@/components/repair-projects/RtPill";

type Props = {
  downloadForWorkers: boolean;
  busy?: boolean;
  onToggleDownload: () => void;
};

const RIGHTS_ROWS: Array<[label: string, lead: boolean, executor: boolean, customer: boolean]> = [
  ["Архивировать, удалить, восстановить проект", true, false, false],
  ["Скачать «Для заказчика»", true, false, false],
  ["Скачать «Полную» версию", true, false, false],
  ["Видеть журнал действий", true, false, false],
];

function yesNo(on: boolean) {
  return <RtPill tone={on ? "good" : ""}>{on ? "Да" : "Нет"}</RtPill>;
}

export function RepairProjectLifecycleRightsPanel({
  downloadForWorkers,
  busy,
  onToggleDownload,
}: Props) {
  const executorDownload = downloadForWorkers;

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
      <small className="muted">
        Архивирует, удаляет и выгружает полную версию только ведущий проекта. Скачивание версии «Для
        заказчика» исполнителям разрешает и отзывает он же.
      </small>
    </section>
  );
}