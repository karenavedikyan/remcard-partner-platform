import type { LoadQuantities } from "@/lib/repair-projects/load-logic";

type Props = {
  load: LoadQuantities;
};

export function RtLoadBar({ load }: Props) {
  if (!load.stages) return null;

  const segments: Array<["done" | "active" | "todo", number]> = [
    ["done", load.done],
    ["active", load.active],
    ["todo", load.todo],
  ];

  return (
    <div className="rt-load" data-testid="rt-load">
      <div
        className="rt-load-bar"
        role="img"
        aria-label={`Этапов: в работе ${load.active}, впереди ${load.todo}, принято ${load.done}`}
      >
        {segments.flatMap(([kind, count]) =>
          Array.from({ length: count }, (_, i) => (
            <i key={`${kind}-${i}`} className={`is-${kind}`} />
          )),
        )}
      </div>
      <p className="rt-load-nums">
        <span className="is-active">
          <b>{load.active}</b> в работе
        </span>
        <span className="is-todo">
          <b>{load.todo}</b> впереди
        </span>
        <span className="is-done">
          <b>{load.done}</b> принято
        </span>
        {load.left ? (
          <span className="is-left">
            задач осталось: <b>{load.left}</b>
          </span>
        ) : null}
      </p>
    </div>
  );
}