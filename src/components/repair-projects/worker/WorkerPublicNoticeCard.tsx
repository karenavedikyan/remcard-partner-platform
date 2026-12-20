import Link from "next/link";
import type { ReactNode } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

type NoticeCardProps = {
  testId: string;
  icon: string;
  ok?: boolean;
  note: ReactNode;
  error?: string;
  actions: ReactNode;
};

/** Карточка «заметка + действия» для публичной страницы мастера (pj-card). */
export function WorkerPublicNoticeCard({ testId, icon, ok, note, error, actions }: NoticeCardProps) {
  return (
    <section className="pj-card" data-testid={testId}>
      <div className={`pj-note${ok ? " is-ok" : ""}`}>
        <RtIconByName name={icon} />
        <span>{note}</span>
      </div>
      {error ? (
        <p className="kp-err" role="alert" data-testid="mw-claim-err">
          {error}
        </p>
      ) : null}
      <div className="pj-actions">{actions}</div>
    </section>
  );
}

export function WorkerCabClaimCard({
  displayName,
  busy,
  error,
  onClaim,
}: {
  displayName: string;
  busy: boolean;
  error: string;
  onClaim: () => void;
}) {
  return (
    <WorkerPublicNoticeCard
      testId="mw-cab"
      icon="user-round"
      note={
        <>
          <strong>Вы вошли в RemCard PROF: {displayName}.</strong> Перенесите задачи в кабинет — проект
          появится в разделе «Проекты». Ссылка продолжит работать.
        </>
      }
      error={error || undefined}
      actions={
        <button
          type="button"
          className="pj-btn primary sm"
          data-testid="mw-to-cab"
          disabled={busy}
          onClick={onClaim}
        >
          Перенести в кабинет
        </button>
      }
    />
  );
}

export function WorkerMovedClaimCard({ onStay }: { onStay: () => void }) {
  return (
    <WorkerPublicNoticeCard
      testId="mw-moved"
      icon="circle-check"
      ok
      note={
        <>
          <strong>Задачи перенесены в ваш кабинет.</strong> Проект — в разделе «Проекты», задачи — во
          вкладке «Мои задачи». По этой ссылке они тоже открываются.
        </>
      }
      actions={
        <>
          <Link className="pj-btn primary" href="/projects/tasks" data-testid="mw-open-cab">
            Открыть кабинет
          </Link>
          <button type="button" className="pj-btn" data-testid="mw-stay" onClick={onStay}>
            Остаться на странице
          </button>
        </>
      }
    />
  );
}