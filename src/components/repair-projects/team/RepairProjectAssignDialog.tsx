"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { remcardFetch } from "@/lib/api-client";
import type {
  RepairProjectRouteStage,
  RepairProjectRouteTask,
} from "@/lib/repair-projects/detail-types";
import type { PartnerSearchResult } from "@/lib/types";
import {
  assignWorkOptions,
  buildAssignRequestBody,
  memberInitials,
  openTasksInAssignScope,
  whoAccessHint,
} from "@/lib/repair-projects/team-logic";
import type { RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";
import { stepGroups, type StageTaskStepGroup } from "@/lib/repair-projects/stage-tasks-logic";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import {
  ASSIGN_LINK_MASTER_DUPLICATE_MESSAGE,
  type RepairProjectAssignSubmitResult,
} from "@/lib/repair-projects/worker-link-flow";
import type { PostRepairProjectAssignBody } from "@/lib/repair-projects/team-types";

export type RepairProjectAssignDialogProps = {
  open: boolean;
  title: string;
  stage: RepairProjectRouteStage;
  stageL1Id: string;
  navigator: RepairNavigatorRef;
  executors: RepairProjectTeamMemberRow[];
  viewerMemberId: string | null;
  memberName: (memberId: string | null) => string;
  initialWorkKey?: string;
  preselectMemberId?: string | null;
  busy?: boolean;
  /** LEAD: поле «Сумма в фонд оплаты» (scope part — строка уходит в API, сводка на «Деньгах» скрыта). */
  showFundSum?: boolean;
  scopeWhole?: boolean;
  onClose: () => void;
  onSubmit: (body: PostRepairProjectAssignBody) => Promise<RepairProjectAssignSubmitResult>;
  onAssigned?: (result: Extract<RepairProjectAssignSubmitResult, { ok: true }>) => void;
  onWorkerLink?: (memberId: string) => void;
};

type WhoChoice =
  | { kind: "member"; memberId: string }
  | { kind: "link" }
  | { kind: "find" };

function taskBuckets(
  group: StageTaskStepGroup,
  open: RepairProjectRouteTask[],
): Array<{ title: string | null; tasks: RepairProjectRouteTask[] }> {
  const root = open.filter(
    (t) => t.stepId === group.id && !t.nestedSubStageId,
  );
  const buckets: Array<{ title: string | null; tasks: RepairProjectRouteTask[] }> = [];
  if (root.length) buckets.push({ title: null, tasks: root });
  for (const sub of group.subs) {
    const subTasks = open.filter((t) => t.nestedSubStageId === sub.id);
    if (subTasks.length) buckets.push({ title: sub.title, tasks: subTasks });
  }
  return buckets;
}

export function RepairProjectAssignDialog({
  open,
  title,
  stage,
  stageL1Id,
  navigator,
  executors,
  viewerMemberId,
  memberName,
  initialWorkKey,
  preselectMemberId,
  busy,
  showFundSum,
  scopeWhole = true,
  onClose,
  onSubmit,
  onAssigned,
  onWorkerLink,
}: RepairProjectAssignDialogProps) {
  const linkNameRef = useRef<HTMLInputElement>(null);
  const groups = useMemo(
    () => stepGroups(stage, navigator, stageL1Id),
    [stage, navigator, stageL1Id],
  );
  const workOptions = useMemo(() => assignWorkOptions(groups), [groups]);
  const defaultWork =
    initialWorkKey && workOptions.some((w) => w.id === initialWorkKey)
      ? initialWorkKey
      : workOptions[0]?.id ?? "*";

  const [workKey, setWorkKey] = useState(defaultWork);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [who, setWho] = useState<WhoChoice>(
    preselectMemberId
      ? { kind: "member", memberId: preselectMemberId }
      : executors[0]
        ? { kind: "member", memberId: executors[0].id }
        : { kind: "link" },
  );
  const [linkName, setLinkName] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [fundSum, setFundSum] = useState("");
  const [partnerQuery, setPartnerQuery] = useState("");
  const [partnerHits, setPartnerHits] = useState<PartnerSearchResult[]>([]);
  const [partnerPick, setPartnerPick] = useState<PartnerSearchResult | null>(null);
  const [whoErr, setWhoErr] = useState(false);
  const [linkDupErr, setLinkDupErr] = useState(false);

  useEffect(() => {
    if (!open) return;
    setWorkKey(defaultWork);
    const openInScope = openTasksInAssignScope(stage, defaultWork);
    setChecked(new Set(openInScope.map((t) => t.id)));
    setWho(
      preselectMemberId
        ? { kind: "member", memberId: preselectMemberId }
        : executors[0]
          ? { kind: "member", memberId: executors[0].id }
          : { kind: "link" },
    );
    setDueDate("");
    setFundSum("");
    setLinkName("");
    setPartnerQuery("");
    setPartnerHits([]);
    setPartnerPick(null);
    setWhoErr(false);
    setLinkDupErr(false);
  }, [open, defaultWork, stage, preselectMemberId, executors]);

  useEffect(() => {
    const openInScope = openTasksInAssignScope(stage, workKey);
    setChecked(new Set(openInScope.map((t) => t.id)));
  }, [workKey, stage]);

  useEffect(() => {
    if (who.kind !== "find" || partnerQuery.trim().length < 2) {
      setPartnerHits([]);
      return;
    }
    const ac = new AbortController();
    const t = window.setTimeout(() => {
      void remcardFetch<{ partners: PartnerSearchResult[] }>(
        `/api/partnership/search?q=${encodeURIComponent(partnerQuery.trim())}&limit=8`,
        { signal: ac.signal },
      )
        .then((data) => setPartnerHits(data.partners ?? []))
        .catch(() => {});
    }, 280);
    return () => {
      ac.abort();
      window.clearTimeout(t);
    };
  }, [who.kind, partnerQuery]);

  const openInScope = openTasksInAssignScope(stage, workKey);
  const stepGroupsWithTasks = groups.filter((g) => g.id !== "__own__");

  const curWhoForWork = (key: string) => {
    const tasks = openTasksInAssignScope(stage, key);
    const ids = new Set(
      tasks.map((t) => t.responsibleMemberId).filter(Boolean) as string[],
    );
    if (ids.size === 1) return [...ids][0]!;
    return null;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLinkDupErr(false);
    let target:
      | { kind: "member"; memberId: string }
      | { kind: "partner"; partnerPublicId: string }
      | { kind: "link"; displayName: string }
      | null = null;
    if (who.kind === "member") target = who;
    else if (who.kind === "link") {
      const name = linkName.trim();
      if (!name) {
        setWhoErr(true);
        return;
      }
      target = { kind: "link", displayName: name };
    } else if (partnerPick) {
      target = { kind: "partner", partnerPublicId: partnerPick.id };
    } else {
      setWhoErr(true);
      return;
    }
  setWhoErr(false);
    const body = buildAssignRequestBody({
      stageRowId: stage.id,
      workKey,
      checkedTaskIds: [...checked],
      allOpenInScope: openInScope.map((t) => t.id),
      target,
      dueDate,
      fundSum: showFundSum ? fundSum : undefined,
    });
    const result = await onSubmit(body);
    if (!result.ok) {
      if (result.linkDuplicate) {
        setLinkDupErr(true);
        linkNameRef.current?.focus();
        return;
      }
      return;
    }
    onAssigned?.(result);
    onClose();
  };

  const toggleTask = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearAllInStep = (groupId: string) => {
    const ids = openTasksInAssignScope(stage, groupId).map((t) => t.id);
    setChecked((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.delete(id);
      return next;
    });
  };

  return (
    <RtDialog open={open} title={title} onClose={onClose} busy={busy} testId="role-dialog">
      <form
        className="stack rt-dialog rt-assign"
        data-testid="rt-assign-form"
        onSubmit={submit}
      >
        {stepGroupsWithTasks.length ? (
          <>
            <fieldset className="rt-assign-block">
              <legend>Что поручаете</legend>
              <div className="rt-works">
                {workOptions.map((w) => (
                  <label key={w.id} className="rt-work">
                    <input
                      type="radio"
                      name="work"
                      value={w.id}
                      checked={workKey === w.id}
                      onChange={() => setWorkKey(w.id)}
                      data-rt-autofocus={w.id === workKey ? true : undefined}
                    />
                    <span>{w.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="rt-assign-tasks" data-rt-assign-tasks data-sel={workKey}>
              {stepGroupsWithTasks.map((g) => {
                const open = openTasksInAssignScope(stage, g.id);
                const visible = workKey === g.id;
                return (
                  <div
                    key={g.id}
                    className="rt-atasks"
                    data-step={g.id}
                    data-testid="rt-assign-tasks"
                    hidden={!visible}
                  >
                    <div className="rt-atasks-head">
                      <span>Какие задачи · невыполненных {open.length}</span>
                      {open.length > 1 ? (
                        <button
                          type="button"
                          className="linkbtn"
                          data-testid="rt-assign-all"
                          onClick={() => clearAllInStep(g.id)}
                        >
                          Снять все
                        </button>
                      ) : null}
                    </div>
                    {open.length ? (
                      <div className="rt-atasks-list">
                        {taskBuckets(g, open).map((bucket) => (
                          <div key={bucket.title ?? "root"}>
                            {bucket.title ? (
                              <p className="rt-atasks-sub">{bucket.title}</p>
                            ) : null}
                            {bucket.tasks.map((t) => {
                              const whoLabel =
                                t.responsibleMemberId === viewerMemberId
                                  ? "вы"
                                  : memberName(t.responsibleMemberId);
                              return (
                                <label key={t.id} className="rt-check">
                                  <input
                                    type="checkbox"
                                    name="t"
                                    value={t.id}
                                    checked={checked.has(t.id)}
                                    onChange={() => toggleTask(t.id)}
                                  />
                                  <span>
                                    {t.title}
                                    <small>сейчас: {whoLabel || "не назначено"}</small>
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <small className="muted">Все задачи подэтапа выполнены — поручать нечего.</small>
                    )}
                  </div>
                );
              })}
              <p
                className="small muted rt-atasks-all"
                data-step="*"
                hidden={workKey !== "*"}
              >
                Весь этап: все невыполненные задачи — {openTasksInAssignScope(stage, "*").length}.
                Чтобы у задач были разные ответственные, выберите подэтап и отметьте нужные
                задачи.
              </p>
            </div>
          </>
        ) : (
          <>
            <input type="hidden" name="work" value="*" />
            <p className="small muted">
              Поручаете все невыполненные задачи этапа —{" "}
              {openTasksInAssignScope(stage, "*").length}. Отдельную задачу можно поручить в
              самой задаче.
            </p>
          </>
        )}

        <fieldset className="rt-assign-block">
          <legend>Кому</legend>
          <div
            className={`rt-who-list${whoErr ? " is-err" : ""}`}
            data-rt-who-list
            data-work={workKey}
          >
            {executors.map((m) => {
              const cur = curWhoForWork(workKey);
              const isCur = cur === m.id;
              const selected = who.kind === "member" && who.memberId === m.id;
              return (
                <div key={m.id} className="rt-who-row">
                  <label
                    className={`rt-who${isCur ? " is-cur" : ""}`}
                    data-rt-who-works={executors
                      .filter((x) => curWhoForWork(workKey) === x.id)
                      .map((x) => x.id)
                      .join(" ")}
                  >
                    <input
                      type="radio"
                      name="who"
                      value={m.id}
                      checked={selected}
                      onChange={() => setWho({ kind: "member", memberId: m.id })}
                    />
                    <span className="rt-ava">{memberInitials(m.name)}</span>
                    <span className="rt-who-main">
                      <strong>{m.name}</strong>
                      <small>
                        {m.roleLabel ?? "Исполнитель"}
                        {whoAccessHint(m)}
                        <i className="rt-who-cur"> · отвечает сейчас</i>
                      </small>
                    </span>
                  </label>
                  {m.access === "by_link" && onWorkerLink ? (
                    <RtButton
                      type="button"
                      variant="ghost"
                      className="rt-btn-sm"
                      data-testid="rt-worker-link"
                      onClick={() => onWorkerLink(m.id)}
                    >
                      <RtIconByName name="link" />
                      Ссылка мастеру
                    </RtButton>
                  ) : null}
                </div>
              );
            })}
            <label className="rt-who rt-who--alt">
              <input
                type="radio"
                name="who"
                value="__link"
                data-testid="rt-who-link"
                checked={who.kind === "link"}
                onChange={() => setWho({ kind: "link" })}
              />
              <span className="rt-ava">
                <RtIconByName name="link" />
              </span>
              <span className="rt-who-main">
                <strong>Мастер по ссылке</strong>
                <small>Без регистрации в RemCard</small>
              </span>
            </label>
            <label className="rt-who rt-who--alt">
              <input
                type="radio"
                name="who"
                value="__find"
                data-testid="rt-who-find"
                checked={who.kind === "find"}
                onChange={() => setWho({ kind: "find" })}
              />
              <span className="rt-ava">
                <RtIconByName name="search" />
              </span>
              <span className="rt-who-main">
                <strong>Найти партнёра</strong>
                <small>Поиск по партнёрам RemCard</small>
              </span>
            </label>
          </div>
          <label className="rt-who-link">
            <RtIconByName name="link" />
            <input
              ref={linkNameRef}
              name="linkname"
              placeholder="Имя мастера — например, Сергей, плиточник"
              aria-label="Имя мастера"
              autoComplete="off"
              value={linkName}
              onChange={(e) => {
                setLinkName(e.target.value);
                setLinkDupErr(false);
              }}
              aria-invalid={linkDupErr || undefined}
            />
          </label>
          {linkDupErr ? (
            <p className="field-error" role="alert" data-rt-link-err>
              {ASSIGN_LINK_MASTER_DUPLICATE_MESSAGE}
            </p>
          ) : null}
          {who.kind === "find" ? (
            <div className="stack" style={{ gap: "var(--s2)" }}>
              <input
                placeholder="Имя или город партнёра"
                aria-label="Поиск партнёра"
                value={partnerQuery}
                onChange={(e) => {
                  setPartnerQuery(e.target.value);
                  setPartnerPick(null);
                }}
              />
              {partnerHits.length ? (
                <div className="rt-who-list">
                  {partnerHits.map((p) => (
                    <label key={p.id} className="rt-who">
                      <input
                        type="radio"
                        name="partner-pick"
                        checked={partnerPick?.id === p.id}
                        onChange={() => setPartnerPick(p)}
                      />
                      <span className="rt-ava">{memberInitials(p.displayName)}</span>
                      <span className="rt-who-main">
                        <strong>{p.displayName}</strong>
                        <small>{p.city ?? "RemCard"}</small>
                      </span>
                    </label>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </fieldset>

        <div className="rt-form rt-assign-terms">
          <label className="field">
            Срок
            <input
              type="date"
              name="due"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              onInput={(e) => setDueDate((e.target as HTMLInputElement).value)}
            />
          </label>
          {showFundSum ? (
            <label className="field">
              Сумма в фонд оплаты, ₽
              <input
                className="rt-num"
                name="sum"
                inputMode="numeric"
                placeholder="Можно внести позже"
                aria-label="Сумма в фонд оплаты, ₽"
                value={fundSum}
                onChange={(e) => setFundSum(e.target.value)}
                data-testid="rt-assign-fund-sum"
              />
              <small className="muted">
                {scopeWhole
                  ? "Сумма попадёт в фонд оплаты мастерам на вкладке «Деньги»."
                  : "Строка фонда создаётся; сводную таблицу на «Деньгах» для проекта по части вы не увидите."}
              </small>
            </label>
          ) : null}
        </div>
        <p className="rt-assign-note">
          <RtIconByName name="lock" />
          <span>
            Исполнитель увидит только свои задачи, адрес объекта и заказчика. Задачи без галочки
            останутся у прежнего ответственного.
          </span>
        </p>
        <div className="rt-dialog-foot">
          <RtButton type="button" variant="ghost" onClick={onClose} disabled={busy}>
            Отмена
          </RtButton>
          <RtButton type="submit" variant="primary" data-testid="rt-assign-save" disabled={busy}>
            <RtIconByName name="user-check" />
            Поручить
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}