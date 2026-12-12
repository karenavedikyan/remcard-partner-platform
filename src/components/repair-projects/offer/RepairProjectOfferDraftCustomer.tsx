"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WizardCustomerPicker } from "@/components/repair-projects/wizard/WizardCustomerPicker";
import {
  fetchCalculatorRef,
  fetchNavigatorRef,
  fetchWizardClients,
} from "@/lib/repair-projects/api";
import { fetchRepairProjectWizardDraft, postWizardOfferFromMaster } from "@/lib/repair-projects/draft-api";
import { RemcardApiError } from "@/lib/api-client";
import {
  buildCreatePayload,
  validateWizardOfferWho,
} from "@/lib/repair-projects/wizard-mapper";
import {
  restoreWizardStateFromSnapshot,
  wizardSnapshotFromState,
} from "@/lib/repair-projects/wizard-draft-serialize";
import type {
  RepairCalculatorRef,
  RepairNavigatorRef,
  RepairWizardState,
  WizardClientOption,
  WizardCustomerKind,
  WizardCustomerMode,
  WizardMember,
} from "@/lib/repair-projects/wizard-types";

type CustomerFields = Pick<
  RepairWizardState,
  "custMode" | "custKind" | "clientAppealId" | "members" | "org"
>;

type Props = {
  projectId: string;
  onSaved: () => void | Promise<void>;
  onError?: (message: string | null) => void;
};

type WizardCtx = {
  state: RepairWizardState;
  calc: RepairCalculatorRef;
  navigator: RepairNavigatorRef;
};

function pickCustomerFields(state: RepairWizardState): CustomerFields {
  return {
    custMode: state.custMode,
    custKind: state.custKind,
    clientAppealId: state.clientAppealId,
    members: state.members.map((m) => ({ ...m })),
    org: state.org,
  };
}

function shouldPersistCustomer(fields: CustomerFields): boolean {
  if (fields.custMode === "later") return true;
  if (fields.custMode === "existing") return Boolean(fields.clientAppealId);
  if (fields.custMode === "new") {
    return Boolean(fields.members.some((m) => m.name.trim()));
  }
  return false;
}

/** Блок «Кому» на экране КП черновика (прототип offerScreen, ветка w). */
export function RepairProjectOfferDraftCustomer({ projectId, onSaved, onError }: Props) {
  const ctxRef = useRef<WizardCtx | null>(null);
  const skipPersistRef = useRef(true);
  const persistSeq = useRef(0);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [clients, setClients] = useState<WizardClientOption[]>([]);
  const [fields, setFields] = useState<CustomerFields>(() => ({
    custMode: "later",
    custKind: "person",
    clientAppealId: "",
    members: [{ name: "", main: true }],
    org: "",
  }));

  const persistCustomer = useCallback(
    async (nextFields: CustomerFields) => {
      const ctx = ctxRef.current;
      if (!ctx || !shouldPersistCustomer(nextFields)) return;
      const merged: RepairWizardState = { ...ctx.state, ...nextFields };
      const validation = validateWizardOfferWho(merged, clients);
      if (validation) {
        setFieldError(validation);
        return;
      }
      setFieldError("");
      const seq = ++persistSeq.current;
      setBusy(true);
      try {
        const clientLabel =
          clients.find((c) => c.appealId === merged.clientAppealId)?.label ?? "";
        await postWizardOfferFromMaster({
          draftProjectId: projectId,
          create: buildCreatePayload(merged, ctx.calc, ctx.navigator, clientLabel),
          wizard: wizardSnapshotFromState(merged),
        });
        if (seq !== persistSeq.current) return;
        ctxRef.current = { ...ctx, state: merged };
        await onSaved();
        onError?.(null);
      } catch (caught) {
        if (seq !== persistSeq.current) return;
        const message =
          caught instanceof RemcardApiError
            ? caught.message
            : "Не удалось сохранить заказчика";
        onError?.(message);
      } finally {
        if (seq === persistSeq.current) setBusy(false);
      }
    },
    [clients, onError, onSaved, projectId],
  );

  useEffect(() => {
    let cancelled = false;
    skipPersistRef.current = true;
    setReady(false);
    void (async () => {
      try {
        const [wire, calc, clientList] = await Promise.all([
          fetchRepairProjectWizardDraft(projectId),
          fetchCalculatorRef(),
          fetchWizardClients(),
        ]);
        let state = restoreWizardStateFromSnapshot(wire.wizard, wire.projectId);
        const roomType = state.obj.scope === "room" ? state.obj.roomType : null;
        const navigator = await fetchNavigatorRef(state.obj.objectType ?? "apartment", roomType);
        if (cancelled) return;
        ctxRef.current = { state, calc, navigator };
        setClients(clientList);
        setFields(pickCustomerFields(state));
        setReady(true);
        skipPersistRef.current = false;
      } catch {
        if (!cancelled) onError?.("Не удалось загрузить черновик мастера");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onError, projectId]);

  useEffect(() => {
    if (!ready || skipPersistRef.current) return;
    if (!shouldPersistCustomer(fields)) return;
    const handle = window.setTimeout(() => {
      void persistCustomer(fields);
    }, 350);
    return () => window.clearTimeout(handle);
  }, [fields, persistCustomer, ready]);

  const patchFields = (patch: Partial<CustomerFields>) => {
    setFields((prev) => ({ ...prev, ...patch }));
  };

  if (!ready) {
    return (
      <div className="rt-offer-to" data-testid="rt-offer-draft-cust-loading">
        <small>Кому</small>
        <span className="muted small">Загрузка…</span>
      </div>
    );
  }

  return (
    <div className="stack rt-offer-draft-cust" data-testid="rt-offer-draft-cust">
      <p className="rt-label">Кому</p>
      <WizardCustomerPicker
        custMode={fields.custMode}
        custKind={fields.custKind}
        clientAppealId={fields.clientAppealId}
        clients={clients}
        members={fields.members}
        org={fields.org}
        laterModeLabel="Без имени"
        requireExplicitClient
        onCustMode={(mode: WizardCustomerMode) => patchFields({ custMode: mode })}
        onCustKind={(kind: WizardCustomerKind) => patchFields({ custKind: kind })}
        onClientAppealId={(id) => patchFields({ clientAppealId: id })}
        onMembers={(members: WizardMember[]) => patchFields({ members })}
        onOrg={(org) => patchFields({ org })}
      />
      {fieldError ? (
        <p className="field-error" role="alert" data-testid="rt-offer-draft-cust-err">
          {fieldError}
        </p>
      ) : null}
      <small data-testid="rt-offer-draft-cust-hint">
        Заказчик подставится в шаг «Заказчик» — второй раз вводить не нужно.
      </small>
      {busy ? (
        <small className="muted" aria-live="polite">
          Сохранение…
        </small>
      ) : null}
    </div>
  );
}