"use client";

import { type FormEvent, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtPill } from "@/components/repair-projects/RtPill";
import type { RepairProjectRouteStage, RepairProjectViewer } from "@/lib/repair-projects/detail-types";
import { formatRub } from "@/lib/repair-projects/format";
import { parseExpenseSum } from "@/lib/repair-projects/stage-extras-logic";
import type { RepairStageExtraWork } from "@/lib/repair-projects/customer-types";
import {
  canEditExtra,
  extraStatusPill,
  extrasTotalsLine,
} from "@/lib/repair-projects/stage-submit-logic";

type Props = {
  stage: RepairProjectRouteStage;
  viewer: RepairProjectViewer;
  busy?: boolean;
  onPropose: (title: string, sum: number) => Promise<boolean>;
  onPatch: (extraId: string, title: string, sum: number) => Promise<boolean>;
  onRevoke: (extraId: string) => Promise<boolean>;
};

export function RepairProjectStageExtrasTab({
  stage,
  viewer,
  busy,
  onPropose,
  onPatch,
  onRevoke,
}: Props) {
  const extras = stage.extras ?? [];
  const showMoneyAmounts = viewer.canSeeMoney;
  const totals = showMoneyAmounts ? extrasTotalsLine(extras) : null;
  const canAdd = viewer.role !== "observer" && stage.status !== "done" && stage.status !== "review";

  return (
    <section className="panel stack" data-testid="rt-stage-body-extras">
      {totals ? <p className="muted">{totals}</p> : null}
      {extras.map((x) => (
        <ExtraRow
          key={x.id}
          extra={x}
          showMoneyAmounts={showMoneyAmounts}
          busy={busy}
          onPatch={onPatch}
          onRevoke={onRevoke}
        />
      ))}
      {!extras.length ? <p className="muted">Дополнительных работ нет.</p> : null}
      {canAdd ? <ProposeForm busy={busy} onPropose={onPropose} /> : null}
      <small>
        Работа вне сметы начинается после согласия заказчика. Согласованная сумма добавляется к
        смете.
      </small>
    </section>
  );
}

function ExtraRow({
  extra,
  showMoneyAmounts = true,
  busy,
  onPatch,
  onRevoke,
}: {
  extra: RepairStageExtraWork;
  showMoneyAmounts?: boolean;
  busy?: boolean;
  onPatch: (id: string, title: string, sum: number) => Promise<boolean>;
  onRevoke: (id: string) => Promise<boolean>;
}) {
  const [edit, setEdit] = useState(false);
  const [title, setTitle] = useState(extra.title);
  const [sumRaw, setSumRaw] = useState(String(extra.sum ?? ""));
  const [label, tone] = extraStatusPill(extra.status);
  const editable = canEditExtra(extra);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const sum = parseExpenseSum(sumRaw);
    if (!title.trim() || sum == null) return;
    const ok = await onPatch(extra.id, title.trim(), sum);
    if (ok) setEdit(false);
  };

  if (edit && editable) {
    return (
      <form className="rt-add stack" onSubmit={(e) => void save(e)}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Доп. работа" />
        <input
          className="rt-num"
          inputMode="numeric"
          value={sumRaw}
          onChange={(e) => setSumRaw(e.target.value)}
          aria-label="Сумма"
        />
        <div className="row">
          <RtButton type="submit" disabled={busy}>
            Сохранить
          </RtButton>
          <RtButton type="button" variant="ghost" onClick={() => setEdit(false)}>
            Отмена
          </RtButton>
        </div>
      </form>
    );
  }

  return (
    <div className="rt-row" data-testid="rt-extra-row">
      <div className="rt-row-main">
        <strong>{extra.title}</strong>
        <small>Дополнительно к смете</small>
      </div>
      {showMoneyAmounts ? <strong className="rt-sum">{formatRub(extra.sum)}</strong> : null}
      <RtPill tone={tone}>{label}</RtPill>
      {editable ? (
        <div className="row">
          <RtButton className="rt-btn-sm" type="button" disabled={busy} onClick={() => setEdit(true)}>
            Изменить
          </RtButton>
          <RtButton
            className="rt-btn-sm"
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => void onRevoke(extra.id)}
          >
            Отозвать
          </RtButton>
        </div>
      ) : null}
    </div>
  );
}

function ProposeForm({
  busy,
  onPropose,
}: {
  busy?: boolean;
  onPropose: (title: string, sum: number) => Promise<boolean>;
}) {
  const [title, setTitle] = useState("");
  const [sumRaw, setSumRaw] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const sum = parseExpenseSum(sumRaw);
    if (!title.trim() || sum == null) return;
    const ok = await onPropose(title.trim(), sum);
    if (ok) {
      setTitle("");
      setSumRaw("");
    }
  };

  return (
    <form className="rt-add" data-testid="rt-extra-propose" onSubmit={(e) => void submit(e)}>
      <input
        name="title"
        placeholder="Что нужно сделать дополнительно"
        aria-label="Доп. работа"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        name="sum"
        inputMode="numeric"
        placeholder="Сумма, ₽"
        aria-label="Сумма"
        className="rt-num"
        value={sumRaw}
        onChange={(e) => setSumRaw(e.target.value)}
      />
      <RtButton type="submit" disabled={busy}>
        <RtIconByName name="send" />
        Предложить заказчику
      </RtButton>
    </form>
  );
}