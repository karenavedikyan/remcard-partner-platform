"use client";

import { useCallback, useEffect, useState } from "react";
import { RtPill } from "@/components/repair-projects/RtPill";
import { fetchRepairProjectEvents } from "@/lib/repair-projects/api";
import type { RepairProjectEventDto } from "@/lib/repair-projects/lifecycle-types";
import { formatIsoDateRu } from "@/lib/repair-projects/format";

type Props = {
  projectId: string;
};

function formatEventAt(at: string): string {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  return d.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function eventLabel(event: RepairProjectEventDto): string {
  const meta = event.meta ?? {};
  switch (event.kind) {
    case "created":
      return "Создал проект";
    case "archived":
      return "Отправил проект в архив";
    case "unarchived":
      return "Вернул проект из архива";
    case "trashed":
      return "Перенёс проект в корзину";
    case "restored":
      return "Восстановил проект из корзины";
    case "purged":
      return "Удалил проект навсегда";
    case "exported": {
      const version = meta.version === "full" ? "полная версия" : "для заказчика";
      const format = meta.format === "zip" ? "ZIP" : "PDF";
      return `Скачал проект: ${version}, ${format}`;
    }
    case "download_for_workers_enabled":
      return "Разрешил исполнителям скачивать проект";
    case "download_for_workers_disabled":
      return "Запретил исполнителям скачивать проект";
    default:
      return event.kind;
  }
}

export function RepairProjectLifecycleJournalPanel({ projectId }: Props) {
  const [events, setEvents] = useState<RepairProjectEventDto[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const rows = await fetchRepairProjectEvents(projectId);
      setEvents(rows);
    } catch {
      setEvents([]);
      setError(true);
    }
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = events ?? [];

  return (
    <section className="panel stack" data-testid="rt-journal">
      <div className="row between">
        <h3>Журнал действий</h3>
        {events ? <RtPill>{`Записей: ${rows.length}`}</RtPill> : null}
      </div>
      {events === null ? <p className="muted">Загрузка журнала…</p> : null}
      {error ? (
        <p className="muted" role="status">
          Не удалось загрузить журнал.
        </p>
      ) : null}
      {rows.map((event) => (
        <div key={event.id} className="rt-row">
          <div className="rt-row-main">
            <strong>{eventLabel(event)}</strong>
            <small>{event.actorName}</small>
          </div>
          <small>{formatEventAt(event.at) || formatIsoDateRu(event.at)}</small>
        </div>
      ))}
      <small className="muted">
        Журнал хранится вместе с проектом и не редактируется. Видит только ведущий.
      </small>
    </section>
  );
}