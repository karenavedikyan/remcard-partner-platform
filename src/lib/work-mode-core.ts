/** Правило «как работает партнёр»: ремонт под ключ или отдельные виды работ.
 * В профиле хранится только выбор партнёра (услуга renovation и явно отмеченные виды).
 * Всё, что входит в ремонт под ключ, добавляется при чтении, а не записывается в профиль. */

export const WORK_MODE_TURNKEY = "renovation" as const;

export const WORK_MODE_TURNKEY_WORKS = [
  "demolition",
  "rough",
  "engineering",
  "electrical",
  "plumbing",
  "tiles",
  "flooring",
  "painting",
  "ceilings",
  "doors",
  "finishing",
] as const;

export const WORK_MODE_TURNKEY_STAGES = [
  "L1-0",
  "L1-1",
  "L1-4",
  "L1-5",
  "L1-7",
  "L1-8",
  "L1-9",
  "L1-10",
  "L1-11",
] as const;

export const WORK_MODE_TURNKEY_TITLE = "Ремонт под ключ · от А до Я";

const uniq = (a: string[]) => [...new Set(a)];

export function workModeIsTurnkey(ids: string[] | null | undefined): boolean {
  return (ids ?? []).includes(WORK_MODE_TURNKEY);
}

/** Явно выбранные виды работ без услуги «под ключ». */
export function workModeExplicitKinds(ids: string[] | null | undefined): string[] {
  return (ids ?? []).filter((id) => id !== WORK_MODE_TURNKEY);
}

/** Услуги с учётом правила под ключ (для поиска и каталога). */
export function workModeEffectiveServices(ids: string[] | null | undefined): string[] {
  return workModeIsTurnkey(ids)
    ? uniq([...(ids ?? []), ...WORK_MODE_TURNKEY_WORKS])
    : [...(ids ?? [])];
}

function stageNo(id: string): number {
  return Number(String(id).split("-")[1]) || 0;
}

/** Этапы с учётом правила под ключ и своих этапов партнёра. */
export function workModeEffectiveStages(
  ids: string[] | null | undefined,
  ownStageIds?: string[] | null,
): string[] {
  const own = ownStageIds ?? [];
  return workModeIsTurnkey(ids)
    ? uniq([...own, ...WORK_MODE_TURNKEY_STAGES]).sort((a, b) => stageNo(a) - stageNo(b))
    : [...own];
}

export type WorkModeSelection = {
  turnkey: boolean;
  kinds: string[];
};

export function workModeIdsFromSelection(selection: WorkModeSelection): string[] {
  return uniq([
    ...(selection.turnkey ? [WORK_MODE_TURNKEY] : []),
    ...(selection.kinds ?? []),
  ]);
}

export function workModeSelectionFromIds(ids: string[] | null | undefined): WorkModeSelection {
  return {
    turnkey: workModeIsTurnkey(ids),
    kinds: workModeExplicitKinds(ids),
  };
}

export type WorkModeDescribe = {
  turnkey: boolean;
  kinds: string[];
  has: boolean;
  short: string;
  extra: string;
  format: string;
};

/** Подпись для каталога и карточки. */
export function workModeDescribe(
  ids: string[] | null | undefined,
  labelOf: (id: string) => string,
  max = 3,
): WorkModeDescribe {
  const tk = workModeIsTurnkey(ids);
  const names = workModeExplicitKinds(ids)
    .map((id) => labelOf(id))
    .filter(Boolean);
  const lim = max || 3;
  const shown =
    names.slice(0, lim).join(", ") +
    (names.length > lim ? ` и ещё ${names.length - lim}` : "");
  const short = tk
    ? WORK_MODE_TURNKEY_TITLE
    : names.length
      ? `Отдельные виды работ: ${shown}`
      : "";
  const extra = tk && names.length ? `Отдельно: ${shown}` : "";
  return {
    turnkey: tk,
    kinds: names,
    has: tk || names.length > 0,
    short,
    extra,
    format: tk ? "Под ключ" : names.length ? "Отдельные виды работ" : "",
  };
}