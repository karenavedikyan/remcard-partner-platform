"use client";

import { useEffect, useMemo, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { WizardStepCustomer } from "@/components/repair-projects/wizard/WizardStepCustomer";
import {
  fetchWizardClients,
  patchRepairProject,
} from "@/lib/repair-projects/api";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import type { RepairCalculatorRef } from "@/lib/repair-projects/wizard-types";
import {
  buildPatchProjectCustomerBody,
  initialAddCustomerFields,
  routeToCalculatorObjectAnswers,
  routeToCustomerWizardEstimate,
  validateAddProjectCustomer,
  workFinishDateForWizard,
} from "@/lib/repair-projects/wizard-mapper";
import type { WizardCustomerKind, WizardCustomerMode, WizardMember } from "@/lib/repair-projects/wizard-types";

type Fields = ReturnType<typeof initialAddCustomerFields>;

type Props = {
  projectId: string;
  detail: RepairProjectDetailResponse;
  calc: RepairCalculatorRef;
  onSaved: (next: RepairProjectDetailResponse) => void;
  onCancel: () => void;
  onSay: (message: string | null) => void;
};

export function RepairProjectAddCustomerForm({
  projectId,
  detail,
  calc,
  onSaved,
  onCancel,
  onSay,
}: Props) {
  const [fields, setFields] = useState<Fields>(() => initialAddCustomerFields(detail.r));
  const [clients, setClients] = useState<Awaited<ReturnType<typeof fetchWizardClients>>>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetchWizardClients().then(setClients);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [projectId]);

  const estimate = useMemo(
    () => routeToCustomerWizardEstimate(detail.r, calc),
    [detail.r, calc],
  );
  const obj = useMemo(() => routeToCalculatorObjectAnswers(detail.r), [detail.r]);

  const clientLabel =
    clients.find((c) => c.appealId === fields.clientAppealId)?.label ?? "";

  const patchField = <K extends keyof Fields>(key: K, value: Fields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value, error: "" }));
  };

  const save = async () => {
    const err = validateAddProjectCustomer(fields, clientLabel);
    if (err) {
      patchField("error", err);
      return;
    }
    const body = buildPatchProjectCustomerBody(fields, clientLabel);
    if (!body.customer) {
      patchField("error", "Укажите заказчика.");
      return;
    }
    setBusy(true);
    try {
      const next = await patchRepairProject(projectId, body);
      onSaved(next);
      onSay("Заказчик добавлен.");
    } catch {
      onSay("Не удалось сохранить заказчика. Повторите.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel stack" data-testid="rt-cust-view">
      <h2>Заказчик</h2>
      <WizardStepCustomer
        calc={calc}
        obj={obj}
        estimate={estimate}
        custMode={fields.custMode}
        custKind={fields.custKind}
        clientAppealId={fields.clientAppealId}
        members={fields.members}
        org={fields.org}
        address={fields.address}
        start={fields.start}
        finish={fields.finish}
        hideLaterMode
        onCustMode={(custMode: WizardCustomerMode) => patchField("custMode", custMode)}
        onCustKind={(custKind: WizardCustomerKind) => patchField("custKind", custKind)}
        onClientAppealId={(clientAppealId) => patchField("clientAppealId", clientAppealId)}
        onActiveClientsChange={setClients}
        onMembers={(members: WizardMember[]) => patchField("members", members)}
        onOrg={(org) => patchField("org", org)}
        onAddress={(address) => patchField("address", address)}
        onStart={(start) =>
          setFields((prev) => ({
            ...prev,
            start,
            finish: workFinishDateForWizard(
              start,
              estimate.dmax,
              prev.finishTouched,
              prev.finish,
            ),
            error: "",
          }))
        }
        onFinish={(finish) =>
          setFields((prev) => ({ ...prev, finish, finishTouched: true, error: "" }))
        }
      />
      {fields.error ? (
        <p className="field-error" role="alert">
          {fields.error}
        </p>
      ) : null}
      <div className="rt-wizard-foot">
        <RtButton type="button" disabled={busy} onClick={onCancel}>
          Отмена
        </RtButton>
        <RtButton
          type="button"
          variant="primary"
          data-testid="rt-cust-save"
          disabled={busy}
          onClick={() => void save()}
        >
          {busy ? "Сохраняем…" : "Сохранить"}
        </RtButton>
      </div>
    </section>
  );
}