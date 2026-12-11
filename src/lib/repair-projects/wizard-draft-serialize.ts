import type {
  RepairProjectWizardAnswers,
  RepairProjectWizardSnapshot,
  WizardDraftSnapshotWire,
} from "@/lib/repair-projects/draft-types";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import type { RepairWizardState } from "@/lib/repair-projects/wizard-types";

export function wizardStateToAnswers(state: RepairWizardState): RepairProjectWizardAnswers {
  return {
    obj: state.obj,
    plan: state.plan,
    name: state.name,
    nameTouched: state.nameTouched,
    address: state.address,
    start: state.start,
    finish: state.finish,
    finishTouched: state.finishTouched,
    scope: state.scope,
    kind: state.kind,
    works: state.works ? [...state.works] : null,
    custMode: state.custMode,
    custKind: state.custKind,
    clientAppealId: state.clientAppealId,
    members: state.members.map((m) => ({ ...m })),
    org: state.org,
  };
}

export function wizardSnapshotFromState(state: RepairWizardState): RepairProjectWizardSnapshot {
  return { step: state.step, answers: wizardStateToAnswers(state) };
}

function isWizardAnswersBlob(
  raw: Record<string, unknown>,
): raw is RepairProjectWizardAnswers & Record<string, unknown> {
  return typeof raw.obj === "object" && raw.obj !== null && !Array.isArray(raw.obj);
}

/** GET drafts/:id → состояние мастера (ответы кабинета или пустая заготовка). */
export function wizardSnapshotFromWire(raw: WizardDraftSnapshotWire): RepairProjectWizardSnapshot {
  const step = Math.min(4, Math.max(1, Number(raw.step))) as 1 | 2 | 3 | 4;
  const answersRaw =
    raw.answers && typeof raw.answers === "object" && !Array.isArray(raw.answers)
      ? (raw.answers as Record<string, unknown>)
      : {};
  if (isWizardAnswersBlob(answersRaw)) {
    return { step, answers: answersRaw as RepairProjectWizardAnswers };
  }
  const base = freshWizardState();
  return { step, answers: wizardStateToAnswers({ ...base, step }) };
}

export function restoreWizardStateFromSnapshot(
  snapshot: RepairProjectWizardSnapshot,
  draftProjectId: string,
): RepairWizardState {
  const base = freshWizardState();
  const a = snapshot.answers;
  return {
    ...base,
    draftProjectId,
    step: snapshot.step,
    obj: { ...base.obj, ...a.obj, custom: a.obj.custom.map((c) => ({ ...c })), customDraft: { ...a.obj.customDraft } },
    plan: {
      own: { ...a.plan.own },
      items: Object.fromEntries(
        Object.entries(a.plan.items).map(([k, rows]) => [k, rows.map((r) => ({ ...r }))]),
      ),
      conds: Object.fromEntries(
        Object.entries(a.plan.conds).map(([k, c]) => [k, { ...c }]),
      ),
      condsOwn: a.plan.condsOwn.map((c) => ({ ...c })),
      exclOff: [...a.plan.exclOff],
      exclOwn: [...a.plan.exclOwn],
    },
    name: a.name,
    nameTouched: a.nameTouched,
    address: a.address,
    start: a.start,
    finish: a.finish,
    finishTouched: a.finishTouched,
    scope: a.scope,
    kind: a.kind,
    works: a.works ? new Set(a.works) : null,
    custMode: a.custMode,
    custKind: a.custKind,
    clientAppealId: a.clientAppealId,
    members: a.members.map((m) => ({ ...m })),
    org: a.org,
    error: "",
  };
}

/** После КП в прототипе — всегда шаг 3 «Мои этапы». */
export function wizardStateAfterOfferContinue(state: RepairWizardState): RepairWizardState {
  return { ...state, step: 3, error: "" };
}