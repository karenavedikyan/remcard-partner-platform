"use client";

import { useCallback, useEffect, useState } from "react";
import { RtPill } from "@/components/repair-projects/RtPill";
import { fetchRepairProjectEvents } from "@/lib/repair-projects/api";
import type { RepairProjectEventDto } from "@/lib/repair-projects/lifecycle-types";
import { formatIsoDateRu } from "@/lib/repair-projects/format";
import { repairProjectEventLabel } from "@/lib/repair-projects/repair-project-event-label";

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
            <strong>{repairProjectEventLabel(event)}</strong>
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