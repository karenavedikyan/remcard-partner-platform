"use client";

import { useEffect, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { WizardStepQuestions } from "@/components/repair-projects/wizard/WizardStepQuestions";
import { RemcardApiError } from "@/lib/api-client";
import { patchRepairProjectEstimate, postRepairEstimate } from "@/lib/repair-projects/api";
import {
  questionValid,
  shouldShowWqNextButton,
  visibleWizardQuestions,
} from "@/lib/repair-projects/wizard-mapper";
import { toApiCalculatorAnswers } from "@/lib/repair-projects/wizard-api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import type {
  CalculatorObjectAnswers,
  RepairCalculatorRef,
  RepairEstimateResponse,
} from "@/lib/repair-projects/wizard-types";

type Props = {
  open: boolean;
  onClose: () => void;
  projectId: string;
  calc: RepairCalculatorRef;
  initialObj: CalculatorObjectAnswers;
  plan: Record<string, unknown>;
  onSaved: (detail: RepairProjectDetailResponse) => void;
  onError: (message: string) => void;
};

export function RepairProjectEstimateAnswersDialog({
  open,
  onClose,
  projectId,
  calc,
  initialObj,
  plan,
  onSaved,
  onError,
}: Props) {
  const [obj, setObj] = useState(initialObj);
  const [qIndex, setQIndex] = useState(0);
  const [estimatePreview, setEstimatePreview] = useState<RepairEstimateResponse | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setObj({
      ...initialObj,
      customDraft: { label: "", sum: "", perM2: "", mode: "m2", err: "" },
    });
    setQIndex(0);
    setEstimatePreview(null);
  }, [open, initialObj]);

  const visible = useMemo(() => visibleWizardQuestions(obj), [obj]);
  const q = visible[Math.max(0, Math.min(qIndex, visible.length - 1))];
  const valid = q ? questionValid(q, obj, calc.cities) : false;
  const showNext = q ? shouldShowWqNextButton(q, obj, calc.cities, false) : false;
  const atLast = q?.last ?? qIndex >= visible.length - 1;

  useEffect(() => {
    if (!open || !obj.segment) {
      setEstimatePreview(null);
      return;
    }
    let cancelled = false;
    void postRepairEstimate({
      calculatorAnswers: toApiCalculatorAnswers(obj, calc.locality?.otherCityId ?? "other"),
      plan,
    }).then((est) => {
      if (!cancelled) setEstimatePreview(est);
    });
    return () => {
      cancelled = true;
    };
  }, [open, obj, plan, calc.locality?.otherCityId]);

  const save = async () => {
    setBusy(true);
    try {
      const calculatorAnswers = toApiCalculatorAnswers(obj, calc.locality?.otherCityId ?? "other");
      const detail = await patchRepairProjectEstimate(projectId, { calculatorAnswers, plan });
      onSaved(detail);
    } catch (caught) {
      onError(caught instanceof RemcardApiError ? caught.message : "Не удалось сохранить ответы");
    } finally {
      setBusy(false);
    }
  };

  return (
    <RtDialog
      open={open}
      title="Ответы калькулятора"
      onClose={onClose}
      busy={busy}
      testId="rt-est-answers-dialog"
      sheetClassName="rt-dialog-wide"
    >
      <WizardStepQuestions
        calc={calc}
        obj={obj}
        qIndex={qIndex}
        estimatePreview={estimatePreview}
        segmentComparison={obj.segment ? estimatePreview : null}
        wqAutoAfterPick={false}
        onObjChange={(patch) => setObj((prev) => ({ ...prev, ...patch }))}
        onCustomChange={(custom) => setObj((prev) => ({ ...prev, custom }))}
        onNext={() => setQIndex((i) => Math.min(i + 1, visible.length - 1))}
        onPrev={() => setQIndex((i) => Math.max(0, i - 1))}
        onSkip={() => setQIndex((i) => Math.min(i + 1, visible.length - 1))}
        onSkipAll={() => setQIndex(visible.length - 1)}
      />
      <div className="row end gap rt-dialog-actions">
        <RtButton type="button" variant="ghost" disabled={busy} onClick={onClose}>
          Отмена
        </RtButton>
        {atLast ? (
          <RtButton type="button" variant="primary" disabled={busy || !valid} onClick={() => void save()}>
            Сохранить
          </RtButton>
        ) : showNext ? (
          <RtButton
            type="button"
            variant="primary"
            disabled={!valid}
            onClick={() => setQIndex((i) => Math.min(i + 1, visible.length - 1))}
          >
            Далее
          </RtButton>
        ) : null}
      </div>
    </RtDialog>
  );
}