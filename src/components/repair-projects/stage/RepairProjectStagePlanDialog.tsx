"use client";

import { FormEvent, useEffect, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtField } from "@/components/repair-projects/RtField";
import type { RepairProjectRouteStage } from "@/lib/repair-projects/detail-types";
import { parsePlanAmount } from "@/lib/repair-projects/stage-extras-logic";

type Props = {
  open: boolean;
  stage: RepairProjectRouteStage;
  busy?: boolean;
  onClose: () => void;
  onSave: (planOwn: number, planMat: number) => void;
};

export function RepairProjectStagePlanDialog({ open, stage, busy, onClose, onSave }: Props) {
  const pf = stage.planFact;
  const [own, setOwn] = useState("");
  const [mat, setMat] = useState("");

  useEffect(() => {
    if (!open) return;
    setOwn(pf?.plan.total ? String(pf.plan.total) : stage.planOwn != null ? String(stage.planOwn) : "");
    setMat(pf?.plan.m != null ? String(pf.plan.m) : stage.planMat != null ? String(stage.planMat) : "0");
  }, [open, pf, stage.planMat, stage.planOwn]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const planOwn = parsePlanAmount(own);
    const planMat = parsePlanAmount(mat);
    if (planOwn == null || planMat == null) return;
    if (planMat > planOwn) return;
    onSave(planOwn, planMat);
  };

  return (
    <RtDialog open={open} title="План этапа" onClose={onClose} busy={busy} testId="rt-stage-plan-dialog">
      <form className="stack" onSubmit={submit}>
        <RtField label="Сумма этапа, ₽">
          <input
            className="rt-num"
            inputMode="numeric"
            value={own}
            onChange={(e) => setOwn(e.target.value)}
            required
          />
        </RtField>
        <RtField label="Из них материалы, ₽">
          <input
            className="rt-num"
            inputMode="numeric"
            value={mat}
            onChange={(e) => setMat(e.target.value)}
            required
          />
        </RtField>
        <small className="muted">Материалы не могут быть больше суммы этапа.</small>
        <div className="row">
          <RtButton type="button" variant="default" onClick={onClose}>
            Отмена
          </RtButton>
          <RtButton type="submit" variant="primary" disabled={busy}>
            Сохранить
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}