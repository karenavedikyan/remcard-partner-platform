import type { PartnerTaxonomyItem, PartnerTaxonomyResponse } from "@/lib/types";
import { cleanTaxonomyProposalText } from "@/lib/taxonomy-proposal-normalize";
import {
  WORK_MODE_TURNKEY,
  workModeDescribe,
  workModeIdsFromSelection,
  workModeSelectionFromIds,
} from "@/lib/work-mode-core";

export type WorkModeDraft = {
  turnkey: boolean;
  kinds: string[];
  kindsOpen: boolean;
  q: string;
  own: string;
  ownError: string;
};

export function emptyWorkModeDraft(): WorkModeDraft {
  return { turnkey: false, kinds: [], kindsOpen: false, q: "", own: "", ownError: "" };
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

/** Как workModeKindsOn в прототипе: явный kindsOpen=false закрывает блок. */
export function workModeKindsSectionOpen(draft: WorkModeDraft): boolean {
  return draft.kindsOpen ?? draft.kinds.length > 0;
}

export function workModeServiceIdsFromDraft(draft: WorkModeDraft): string[] {
  return workModeIdsFromSelection({
    turnkey: draft.turnkey,
    kinds: workModeKindsSectionOpen(draft) ? draft.kinds : [],
  });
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
  return {
    ...fromProps,
    kindsOpen: prev.kindsOpen || fromProps.kindsOpen,
    q: prev.q,
    own: prev.own,
    ownError: prev.ownError,
  };
}

export function workModeDraftIsValid(draft: WorkModeDraft): boolean {
  const kindsOn = workModeKindsSectionOpen(draft);
  return (draft.turnkey || kindsOn) && (!kindsOn || draft.kinds.length > 0);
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