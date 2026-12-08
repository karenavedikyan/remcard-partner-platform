"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RemcardApiError } from "@/lib/api-client";
import { postRepairProjectCalc } from "@/lib/repair-projects/api";
import { pickGroupsForAddDialog } from "@/lib/repair-projects/calc-logic";
import type { RepairProjectCalcsReference } from "@/lib/repair-projects/calc-types";
import type { RepairProjectRoute } from "@/lib/repair-projects/detail-types";
import { repairProjectCalcPath } from "@/lib/repair-projects/routes";
import type { RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";

type Props = {
  open: boolean;
  onClose: () => void;
  projectId: string;
  r: RepairProjectRoute;
  navigator: RepairNavigatorRef;
  reference: RepairProjectCalcsReference | null;
};

export function RepairProjectCalcAddDialog({
  open,
  onClose,
  projectId,
  r,
  navigator,
  reference,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const groups = reference
    ? pickGroupsForAddDialog(r, navigator, reference)
    : [];

  const goCalc = async (stageL1Id: string, calcId: string, workId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const option = reference?.calcOptions.find((o) => o.id === calcId);
      const created = await postRepairProjectCalc(projectId, {
        stageL1Id,
        workId,
        calcId,
        source: "calc",
        inputs: option?.defaultInputs,
      });
      onClose();
      router.push(repairProjectCalcPath(projectId, created.id));
    } catch (caught) {
      if (caught instanceof RemcardApiError) {
        window.alert(caught.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const goManual = async (stageL1Id: string, workId: string, title: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const created = await postRepairProjectCalc(projectId, {
        stageL1Id,
        workId,
        source: "manual",
        title,
        lines: [],
      });
      onClose();
      router.push(repairProjectCalcPath(projectId, created.id));
    } catch (caught) {
      if (caught instanceof RemcardApiError) {
        window.alert(caught.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <RtDialog open={open} title="Добавить расчёт" onClose={onClose} busy={busy} testId="rt-calc-add-dialog">
      <div className="rt-dialog-body stack">
        {!reference ? <p className="muted">Загрузка…</p> : null}
        {groups.map(({ stageL1Id, stageName, works }) => (
          <div key={stageL1Id} className="rt-pick">
            <h3>{stageName}</h3>
            <div className="rt-pick-list">
              {works.map((w) =>
                w.calcIds.length ? (
                  w.calcIds.map((calcId) => {
                    const label = reference?.calcs[calcId] ?? calcId;
                    return (
                      <button
                        key={`${w.id}-${calcId}`}
                        type="button"
                        className="rt-pick-item"
                        disabled={busy}
                        data-testid={`rt-pick-${calcId}`}
                        onClick={() => void goCalc(stageL1Id, calcId, w.id)}
                      >
                        <RtIconByName name="calculator" />
                        <span>
                          <strong>{label}</strong>
                          <small>
                            Калькулятор · {w.name}
                          </small>
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <button
                    key={w.id}
                    type="button"
                    className="rt-pick-item"
                    disabled={busy}
                    onClick={() => void goManual(stageL1Id, w.id, w.name)}
                  >
                    <RtIconByName name="pencil" />
                    <span>
                      <strong>{w.name}</strong>
                      <small>Смета вручную</small>
                    </span>
                  </button>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </RtDialog>
  );
}