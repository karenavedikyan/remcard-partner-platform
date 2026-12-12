import type { PartnerTaxonomyItem, PartnerTaxonomyResponse } from "@/lib/types";
import { cleanTaxonomyProposalText } from "@/lib/taxonomy-proposal-normalize";
import {
  WORK_MODE_TURNKEY,
  WORK_MODE_TURNKEY_TITLE,
  workModeDescribe,
  workModeIdsFromSelection,
  workModeSelectionFromIds,
} from "@/lib/work-mode-core";

export const WORK_MODE_PROPOSAL_PREFIX = "wm-pending:" as const;

export type WorkModePendingProposal = {
  key: string;
  label: string;
};

export type WorkModeDraft = {
  turnkey: boolean;
  kinds: string[];
  kindsOpen: boolean;
  pendingProposals: WorkModePendingProposal[];
  q: string;
  own: string;
  ownError: string;
};

/** UI snapshot for registration draft / finish (no q/own). */
export type WorkModeUiSnapshot = Pick<
  WorkModeDraft,
  "turnkey" | "kinds" | "kindsOpen" | "pendingProposals"
>;

export function emptyWorkModeDraft(): WorkModeDraft {
  return {
    turnkey: false,
    kinds: [],
    kindsOpen: false,
    pendingProposals: [],
    q: "",
    own: "",
    ownError: "",
  };
}

export function isWorkModeProposalKind(id: string): boolean {
  return id.startsWith(WORK_MODE_PROPOSAL_PREFIX);
}

export function workModeTaxonomyKindIds(kinds: string[]): string[] {
  return kinds.filter((id) => !isWorkModeProposalKind(id));
}

export function createWorkModePendingProposal(raw: string): WorkModePendingProposal | null {
  const label = cleanTaxonomyProposalText(raw);
  if (label.length < 2 || label.length > 80) return null;
  const key = `${WORK_MODE_PROPOSAL_PREFIX}${normalizeLabelKey(label)}`;
  return { key, label };
}

export function workModeUiSnapshotFromDraft(draft: WorkModeDraft): WorkModeUiSnapshot {
  return {
    turnkey: draft.turnkey,
    kinds: [...draft.kinds],
    kindsOpen: draft.kindsOpen,
    pendingProposals: [...draft.pendingProposals],
  };
}

export function workModeDraftFromUiSnapshot(snapshot: WorkModeUiSnapshot): WorkModeDraft {
  return {
    ...emptyWorkModeDraft(),
    turnkey: snapshot.turnkey,
    kinds: [...snapshot.kinds],
    kindsOpen: snapshot.kindsOpen,
    pendingProposals: [...snapshot.pendingProposals],
  };
}

export function workModeDraftFromServiceIds(ids: string[]): WorkModeDraft {
  const { turnkey, kinds } = workModeSelectionFromIds(ids);
  return {
    ...emptyWorkModeDraft(),
    turnkey,
    kinds,
    kindsOpen: kinds.length > 0,
  };
}

export function workModeDraftFromServiceIdsAndSnapshot(
  ids: string[],
  snapshot?: WorkModeUiSnapshot | null,
): WorkModeDraft {
  if (!snapshot) return workModeDraftFromServiceIds(ids);
  const base = workModeDraftFromServiceIds(ids);
  return mergeWorkModeDraftFromServiceIds(
    workModeDraftFromUiSnapshot(snapshot),
    ids,
  );
}

/** Как workModeKindsOn в прототипе: явный kindsOpen=false закрывает блок. */
export function workModeKindsSectionOpen(draft: WorkModeDraft): boolean {
  return draft.kindsOpen ?? draft.kinds.length > 0;
}

export function workModeServiceIdsFromDraft(draft: WorkModeDraft): string[] {
  const kinds = workModeKindsSectionOpen(draft) ? workModeTaxonomyKindIds(draft.kinds) : [];
  return workModeIdsFromSelection({
    turnkey: draft.turnkey,
    kinds,
  });
}

export function workModeSelectedKindCount(draft: WorkModeDraft): number {
  if (!workModeKindsSectionOpen(draft)) return 0;
  return draft.kinds.length;
}

export function workModeServiceIdsEqual(a: string[], b: string[]): boolean {
  const left = [...a].sort();
  const right = [...b].sort();
  if (left.length !== right.length) return false;
  return left.every((id, index) => id === right[index]);
}

/** Слияние ids из пропса с локальным UI-черновиком; не затирает kindsOpen/q/own от собственного onChange. */
export function mergeWorkModeDraftFromServiceIds(
  prev: WorkModeDraft,
  serviceSpecializationIds: string[],
): WorkModeDraft {
  if (workModeServiceIdsEqual(workModeServiceIdsFromDraft(prev), serviceSpecializationIds)) {
    return prev;
  }
  const fromProps = workModeDraftFromServiceIds(serviceSpecializationIds);
  const proposalKinds = prev.kinds.filter(isWorkModeProposalKind);
  const pendingProposals = prev.pendingProposals.filter((p) => proposalKinds.includes(p.key));
  return {
    ...fromProps,
    kinds: [...new Set([...fromProps.kinds, ...proposalKinds])],
    pendingProposals,
    kindsOpen: prev.kindsOpen || fromProps.kindsOpen,
    q: prev.q,
    own: prev.own,
    ownError: prev.ownError,
  };
}

export function workModeDraftIsValid(draft: WorkModeDraft): boolean {
  const kindsOn = workModeKindsSectionOpen(draft);
  return (draft.turnkey || kindsOn) && (!kindsOn || workModeSelectedKindCount(draft) > 0);
}

export function workModeValidateDraft(draft: WorkModeDraft): {
  valid: boolean;
  error: string;
} {
  return {
    valid: workModeDraftIsValid(draft),
    error: workModeDraftValidationError(draft),
  };
}

export function workModeDraftValidationError(draft: WorkModeDraft): string {
  if (workModeDraftIsValid(draft)) return "";
  const kindsOn = workModeKindsSectionOpen(draft);
  return kindsOn
    ? "Отметьте хотя бы один вид работ."
    : "Выберите хотя бы один вариант.";
}

export function workModeCatalogSummary(
  ids: string[],
  taxonomy: PartnerTaxonomyResponse,
  max = 3,
) {
  return workModeDescribe(ids, (id) => serviceLabel(taxonomy.services, id), max);
}

/** Каталоговая подпись с учётом локальных предложений «на проверке». */
export function workModePickerCatalogSummary(
  draft: WorkModeDraft,
  taxonomy: PartnerTaxonomyResponse,
  max = 3,
) {
  const ids = workModeServiceIdsFromDraft(draft);
  const proposalNames =
    workModeKindsSectionOpen(draft)
      ? draft.pendingProposals
          .filter((p) => draft.kinds.includes(p.key))
          .map((p) => p.label)
      : [];
  const base = workModeDescribe(ids, (id) => serviceLabel(taxonomy.services, id), max);
  if (!proposalNames.length) return base;
  const mergedNames = [...base.kinds, ...proposalNames];
  const lim = max || 3;
  const shown =
    mergedNames.slice(0, lim).join(", ") +
    (mergedNames.length > lim ? ` и ещё ${mergedNames.length - lim}` : "");
  const short = base.turnkey
    ? WORK_MODE_TURNKEY_TITLE
    : mergedNames.length
      ? `Отдельные виды работ: ${shown}`
      : base.short;
  const extra =
    base.turnkey && mergedNames.length
      ? `Отдельно: ${shown}`
      : base.extra;
  return {
    ...base,
    kinds: mergedNames,
    has: base.has || mergedNames.length > 0,
    short,
    extra,
  };
}

export function workModeHomeHint(draft: WorkModeDraft): string {
  return workModeKindsSectionOpen(draft) && draft.kinds.length
    ? "календарь заказов"
    : "проекты и дела на сегодня";
}

export function workModeKindsPrompt(draft: WorkModeDraft): string {
  return draft.turnkey
    ? "На какие работы берёте отдельные заказы?"
    : "Что именно? Можно несколько";
}

export function workModeKindChoices(taxonomy: PartnerTaxonomyResponse): PartnerTaxonomyItem[] {
  return taxonomy.services.filter((x) => x.id !== WORK_MODE_TURNKEY);
}

export function workModeKindVisible(
  draft: WorkModeDraft,
  item: PartnerTaxonomyItem,
): boolean {
  const q = draft.q.trim().toLocaleLowerCase("ru");
  if (!q) return true;
  const label = item.label.toLocaleLowerCase("ru");
  return label.includes(q) || draft.kinds.includes(item.id);
}

function normalizeLabelKey(value: string): string {
  return cleanTaxonomyProposalText(value)
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function serviceLabel(services: PartnerTaxonomyItem[], id: string): string {
  return services.find((x) => x.id === id)?.label ?? "";
}

/** Найти услугу в справочнике по введённому названию (как addDirection в прототипе). */
export function resolveCustomWorkKindId(
  taxonomy: PartnerTaxonomyResponse,
  raw: string,
): { ok: true; id: string } | { ok: false; error: string } {
  const label = cleanTaxonomyProposalText(raw);
  if (label.length < 2 || label.length > 80) {
    return { ok: false, error: "Введите название от 2 до 80 символов." };
  }
  const key = normalizeLabelKey(label);
  const existing = taxonomy.services.find(
    (item) => normalizeLabelKey(item.label) === key,
  );
  if (existing) return { ok: true, id: existing.id };
  return {
    ok: false,
    error: "Такого вида работ нет в справочнике. Выберите из списка или найдите через поиск.",
  };
}