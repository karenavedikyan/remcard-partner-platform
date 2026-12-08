"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RepairProjectCalcAddDialog } from "@/components/repair-projects/calc/RepairProjectCalcAddDialog";
import { RepairProjectEstimatePanel } from "@/components/repair-projects/estimate/RepairProjectEstimatePanel";
import { RtShowToggle } from "@/components/repair-projects/calc/RtShowToggle";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectSay } from "@/components/repair-projects/RepairProjectSay";
import { RtNote } from "@/components/repair-projects/RtNote";
import { RtPill } from "@/components/repair-projects/RtPill";
import { RemcardApiError } from "@/lib/api-client";
import {
  fetchRepairProjectCalcs,
  fetchRepairProjectCalcsReference,
  patchRepairProjectCalc,
  postRepairProjectSendEstimate,
} from "@/lib/repair-projects/api";
import {
  CALC_SOURCE_LABEL,
  CALC_STATUS,
  projectHasCustomer,
  projectLeadDisplayName,
  sayAfterSendEstimate,
  stageNameForCalc,
} from "@/lib/repair-projects/calc-ui";
import type { RepairProjectCalcsListResponse, RepairProjectCalcsReference } from "@/lib/repair-projects/calc-types";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { formatRub } from "@/lib/repair-projects/format";
import { repairProjectCalcPath } from "@/lib/repair-projects/routes";
import { isReadOnlyStage } from "@/lib/repair-projects/stage-tasks-logic";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  calc: RepairCalculatorRef;
  navigator: RepairNavigatorRef;
  onDetailChange: (detail: RepairProjectDetailResponse) => void;
};

export function RepairProjectCalcsTab({
  projectId,
  detail,
  calc,
  navigator,
  onDetailChange,
}: Props) {
  const [list, setList] = useState<RepairProjectCalcsListResponse | null>(null);
  const [reference, setReference] = useState<RepairProjectCalcsReference | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [sayMessage, setSayMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const queueRef = useRef(Promise.resolve());
  const { r, viewer } = detail;
  const isLead = viewer.isLead;
  const showEstPanel = r.scope === "whole" && r.roomScope !== "room";
  const estLocked = isReadOnlyStage(viewer) || r.state === "done";
  const hasCustomer = projectHasCustomer(r.customer);
  const leadName = projectLeadDisplayName(r);

  const load = useCallback(async () => {
    try {
      const [calcs, ref] = await Promise.all([
        fetchRepairProjectCalcs(projectId),
        fetchRepairProjectCalcsReference(projectId),
      ]);
      setList(calcs);
      setReference(ref);
    } catch (caught) {
      if (caught instanceof RemcardApiError) setSayMessage(caught.message);
    }
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const patchShow = (calcId: string, show: boolean) => {
    const snapshot = list;
    if (!snapshot) return;
    setList({
      ...snapshot,
      calcs: snapshot.calcs.map((c) => (c.id === calcId ? { ...c, show } : c)),
    });
    queueRef.current = queueRef.current.then(async () => {
      try {
        await patchRepairProjectCalc(projectId, calcId, { show });
      } catch (caught) {
        if (snapshot) setList(snapshot);
        if (caught instanceof RemcardApiError) setSayMessage(caught.message);
      }
    });
  };

  const sendEstimate = async () => {
    setBusy(true);
    try {
      const next = await postRepairProjectSendEstimate(projectId);
      setList(next);
      setSayMessage(sayAfterSendEstimate(isLead, hasCustomer, leadName));
    } catch (caught) {
      if (caught instanceof RemcardApiError) setSayMessage(caught.message);
    } finally {
      setBusy(false);
    }
  };

  const total = list?.routeTotal ?? 0;
  const mat = list?.calcs.reduce((a, c) => a + c.sums.material, 0) ?? 0;
  const drafts =
    list?.calcs.filter((c) => c.status === "draft" && c.show).length ?? 0;

  const sendLabel = isLead
    ? "Отправить смету заказчику"
    : `Передать смету ${leadName?.split(" ")[0] ?? "ведущему"}`;

  return (
    <>
      <RepairProjectSay>{sayMessage}</RepairProjectSay>
      {showEstPanel ? (
        <RepairProjectEstimatePanel
          projectId={projectId}
          r={r}
          calc={calc}
          navigator={navigator}
          locked={estLocked}
          isLead={isLead}
          onDetailChange={onDetailChange}
          onError={(message) => setSayMessage(message)}
        />
      ) : null}
      <div className="rt-toolbar">
        <RtButton
          type="button"
          variant="primary"
          data-testid="rt-calc-add"
          onClick={() => setAddOpen(true)}
        >
          <RtIconByName name="plus" />
          Добавить расчёт
        </RtButton>
        <p className="muted">
          {isLead
            ? "Расчёт привязан к этапу. Из расчётов складывается смета для заказчика."
            : `Расчёт привязан к этапу. ${leadName?.split(" ")[0] ?? "Ведущий"} включает ваши расчёты в общую смету.`}
        </p>
      </div>
      <section className="panel stack">
        {list?.calcs.length ? (
          list.calcs.map((c) => {
            const [label, tone] = [
              CALC_STATUS[c.status].label,
              CALC_STATUS[c.status].tone,
            ] as const;
            return (
              <div key={c.id} className="rt-row rt-calcrow" data-testid={`rt-calc-${c.id}`}>
                <div className="rt-row-main">
                  <Link href={repairProjectCalcPath(projectId, c.id)} className="rt-link">
                    {c.title}
                  </Link>
                  <small>
                    {stageNameForCalc(c.stageL1Id, r, navigator)} · {CALC_SOURCE_LABEL[c.source]}{" "}
                    · версия {c.version}
                  </small>
                </div>
                <strong className="rt-sum">{formatRub(c.sums.total)}</strong>
                <RtPill tone={tone}>{label}</RtPill>
                <RtShowToggle
                  checked={c.show}
                  onChange={(next) => patchShow(c.id, next)}
                />
              </div>
            );
          })
        ) : (
          <p className="muted">
            {r.estimateTotal
              ? "План по этапам уже взят из расчёта всего ремонта. Расчёт по отдельной работе добавляйте, когда нужно уточнить этап."
              : "Расчётов по работам пока нет. Выберите калькулятор или внесите смету вручную."}
          </p>
        )}
      </section>
      {list?.calcs.length ? (
        <section className="panel stack rt-total">
          <h3>{isLead ? "Смета по проекту" : "Смета по моей части"}</h3>
          <div className="rt-totals">
            <div>
              <small>Материалы</small>
              <strong>{formatRub(mat)}</strong>
            </div>
            <div>
              <small>Работы</small>
              <strong>{formatRub(total - mat)}</strong>
            </div>
            <div className="is-main">
              <small>Итого</small>
              <strong>{formatRub(total)}</strong>
            </div>
          </div>
          <div className="row">
            <RtButton type="button" variant="primary" disabled={busy} onClick={() => void sendEstimate()}>
              <RtIconByName name="send" />
              {sendLabel}
            </RtButton>
          </div>
          <small>
            {!isLead
              ? `${leadName ?? "Ведущий"} получит ваши расчёты, включит их в общую смету и согласует её с заказчиком. Каждая передача сохраняется как версия.`
              : `Заказчик увидит только расчёты с отметкой «Показать заказчику»${
                  drafts
                    ? `. Черновиков с отметкой: ${drafts} — они отправятся вместе со сметой`
                    : ""
                }. Он может согласовать смету или попросить правки; каждая отправка сохраняется как версия.`}
          </small>
        </section>
      ) : null}
      <RtNote>
        Калькулятор даёт ориентир. Если вы считаете иначе, включите в расчёте «Свой расчёт»: поправьте
        объёмы и цены или замените расчёт целиком.
      </RtNote>
      <RepairProjectCalcAddDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        projectId={projectId}
        r={r}
        navigator={navigator}
        reference={reference}
      />
    </>
  );
}