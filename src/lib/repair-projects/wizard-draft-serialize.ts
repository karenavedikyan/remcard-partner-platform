import type {
  RepairProjectWizardAnswers,
  RepairProjectWizardSnapshot,
  WizardDraftSnapshotWire,
} from "@/lib/repair-projects/draft-types";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import {
  linkMembersFromDraftWorkerLinks,
  parseAssigneeSeesFromDraft,
  parseLinkMembersFromDraft,
  parseWorkAssigneesFromDraft,
  serializeWorkAssigneesForDraft,
} from "@/lib/repair-projects/wizard-worker-link-logic";
import type { WizardDraftWorkerLinkWire } from "@/lib/repair-projects/wizard-worker-link-logic";
import type {
  CalculatorObjectAnswers,
  RepairPlanEdits,
  RepairWizardState,
  WizardMember,
} from "@/lib/repair-projects/wizard-types";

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
    workAssignees: serializeWorkAssigneesForDraft(state.workAssignees),
    assigneeSees: Object.fromEntries(
      Object.entries(state.assigneeSees).map(([k, v]) => [k, { ...v }]),
    ),
    linkMembers: Object.fromEntries(
      Object.entries(state.linkMembers).map(([k, v]) => [k, { ...v }]),
    ),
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
  return {
    step,
    answers: {
      ...wizardStateToAnswers(base),
      ...answersRaw,
    } as RepairProjectWizardAnswers,
  };
}

function mergeCalculatorObjectAnswers(
  base: CalculatorObjectAnswers,
  partial: Partial<CalculatorObjectAnswers> | undefined,
): CalculatorObjectAnswers {
  if (!partial) {
    return {
      ...base,
      custom: base.custom.map((c) => ({ ...c })),
      customDraft: { ...base.customDraft },
    };
  }
  const custom = Array.isArray(partial.custom)
    ? partial.custom.map((c) => ({ ...c }))
    : base.custom.map((c) => ({ ...c }));
  const customDraft = partial.customDraft
    ? { ...base.customDraft, ...partial.customDraft }
    : { ...base.customDraft };
  return { ...base, ...partial, custom, customDraft };
}

function mergePlanEdits(base: RepairPlanEdits, partial: Partial<RepairPlanEdits> | undefined): RepairPlanEdits {
  if (!partial) {
    return {
      own: { ...base.own },
      items: Object.fromEntries(
        Object.entries(base.items).map(([k, rows]) => [k, rows.map((r) => ({ ...r }))]),
      ),
      conds: Object.fromEntries(
        Object.entries(base.conds).map(([k, c]) => [k, { ...c }]),
      ),
      condsOwn: base.condsOwn.map((c) => ({ ...c })),
      exclOff: [...base.exclOff],
      exclOwn: [...base.exclOwn],
    };
  }
  const items = partial.items
    ? Object.fromEntries(
        Object.entries(partial.items).map(([k, rows]) => [
          k,
          (rows ?? []).map((r) => ({ ...r })),
        ]),
      )
    : Object.fromEntries(
        Object.entries(base.items).map(([k, rows]) => [k, rows.map((r) => ({ ...r }))]),
      );
  const conds = partial.conds
    ? Object.fromEntries(
        Object.entries(partial.conds).map(([k, c]) => [k, { ...c }]),
      )
    : Object.fromEntries(
        Object.entries(base.conds).map(([k, c]) => [k, { ...c }]),
      );
  return {
    own: { ...base.own, ...(partial.own ?? {}) },
    items,
    conds,
    condsOwn: partial.condsOwn
      ? partial.condsOwn.map((c) => ({ ...c }))
      : base.condsOwn.map((c) => ({ ...c })),
    exclOff: partial.exclOff ? [...partial.exclOff] : [...base.exclOff],
    exclOwn: partial.exclOwn ? [...partial.exclOwn] : [...base.exclOwn],
  };
}

function mergeWizardAnswers(
  base: RepairProjectWizardAnswers,
  partial: Partial<RepairProjectWizardAnswers> | undefined,
): RepairProjectWizardAnswers {
  const p = partial ?? {};
  const members: WizardMember[] = Array.isArray(p.members)
    ? p.members.map((m) => ({ ...m }))
    : base.members.map((m) => ({ ...m }));
  return {
    obj: mergeCalculatorObjectAnswers(base.obj, p.obj),
    plan: mergePlanEdits(base.plan, p.plan),
    name: p.name ?? base.name,
    nameTouched: p.nameTouched ?? base.nameTouched,
    address: p.address ?? base.address,
    start: p.start ?? base.start,
    finish: p.finish ?? base.finish,
    finishTouched: p.finishTouched ?? base.finishTouched,
    scope: p.scope ?? base.scope,
    kind: p.kind ?? base.kind,
    works: p.works !== undefined ? (p.works ? [...p.works] : null) : base.works,
    custMode: p.custMode ?? base.custMode,
    custKind: p.custKind ?? base.custKind,
    clientAppealId: p.clientAppealId ?? base.clientAppealId,
    members,
    org: p.org ?? base.org,
    workAssignees: p.workAssignees ? serializeWorkAssigneesForDraft(p.workAssignees) : base.workAssignees,
    assigneeSees: p.assigneeSees
      ? Object.fromEntries(
          Object.entries(p.assigneeSees).map(([k, v]) => [k, { ...v }]),
        )
      : base.assigneeSees,
    linkMembers: p.linkMembers
      ? Object.fromEntries(Object.entries(p.linkMembers).map(([k, v]) => [k, { ...v }]))
      : base.linkMembers,
  };
}

export function restoreWizardStateFromSnapshot(
  snapshot: RepairProjectWizardSnapshot,
  draftProjectId: string,
  options?: { workerLinks?: WizardDraftWorkerLinkWire[] },
): RepairWizardState {
  const base = freshWizardState();
  const partial = snapshot.answers as Partial<RepairProjectWizardAnswers> &
    Record<string, unknown>;
  const mergedAnswers = mergeWizardAnswers(wizardStateToAnswers(base), partial);
  const workAssignees =
    mergedAnswers.workAssignees ??
    parseWorkAssigneesFromDraft(partial.workAssignees);
  const assigneeSees =
    mergedAnswers.assigneeSees ??
    parseAssigneeSeesFromDraft(partial.assigneeSees);
  let linkMembers =
    mergedAnswers.linkMembers ?? parseLinkMembersFromDraft(partial.linkMembers);
  if (!Object.keys(linkMembers).length && options?.workerLinks?.length) {
    linkMembers = linkMembersFromDraftWorkerLinks(options.workerLinks, workAssignees);
  }
  return {
    ...base,
    draftProjectId,
    step: snapshot.step,
    obj: mergedAnswers.obj,
    plan: mergedAnswers.plan,
    name: mergedAnswers.name,
    nameTouched: mergedAnswers.nameTouched,
    address: mergedAnswers.address,
    start: mergedAnswers.start,
    finish: mergedAnswers.finish,
    finishTouched: mergedAnswers.finishTouched,
    scope: mergedAnswers.scope,
    kind: mergedAnswers.kind,
    works: mergedAnswers.works ? new Set(mergedAnswers.works) : null,
    custMode: mergedAnswers.custMode,
    custKind: mergedAnswers.custKind,
    clientAppealId: mergedAnswers.clientAppealId,
    members: mergedAnswers.members,
    org: mergedAnswers.org,
    workAssignees,
    assigneeSees,
    linkMembers,
    error: "",
  };
}

/** После КП в прототипе — всегда шаг 3 «Мои этапы». */
export function wizardStateAfterOfferContinue(state: RepairWizardState): RepairWizardState {
  return { ...state, step: 3, error: "" };
}