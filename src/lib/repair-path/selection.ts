import type { OwnDirection, OwnDirectionKind } from "@/lib/types";
import {
  isOwnDirectionCategoryId,
  isOwnDirectionPending,
  normalizeOwnDirection,
  normalizeOwnDirections,
  ownDirectionsEqual,
  ownKindFromRepairPathSet,
} from "@/lib/own-directions";
import { OWN_ADDED_NOTE, ownMatchedCatalogNotice } from "@/lib/own-direction-notices";
import {
  buildRepairPathIndex,
  findTaxonomyItemByLabel,
  repairPathGroupForOwn,
  repairPathItemStageIds,
  type RepairPathIndex,
  type RepairPathSet,
} from "@/lib/repair-path/taxonomy-index";
import type { PartnerTaxonomyResponse } from "@/lib/types";

export type { RepairPathSet } from "@/lib/repair-path/taxonomy-index";

export type RepairPathExtraItem = { id: string; label: string };

export type RepairPathSelection = {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  ownDirections: OwnDirection[];
  extra: RepairPathExtraItem[];
};

export type RepairPathChange = {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  navigatorStageIds: string[];
  ownDirections: OwnDirection[];
  extra: RepairPathExtraItem[];
};

export function ownDirectionIdsSet(ownDirections: OwnDirection[]): Set<string> {
  return new Set(
    ownDirections
      .map((d) => d.id?.trim())
      .filter((id): id is string => Boolean(id)),
  );
}

function stripOwnDirectionIdsFromLists(
  productCategoryIds: string[],
  serviceSpecializationIds: string[],
  ownIds: Set<string>,
): { productCategoryIds: string[]; serviceSpecializationIds: string[] } {
  const drop = (ids: string[]) =>
    ids.filter((id) => !(isOwnDirectionCategoryId(id) && ownIds.has(id)));
  return {
    productCategoryIds: drop(productCategoryIds),
    serviceSpecializationIds: drop(serviceSpecializationIds),
  };
}

function attachOwnDirectionIdsForPersist(selection: RepairPathSelection): {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
} {
  const productCategoryIds = [...selection.productCategoryIds];
  const serviceSpecializationIds = [...selection.serviceSpecializationIds];
  for (const d of selection.ownDirections) {
    const id = d.id?.trim();
    if (!id) continue;
    if (d.kind === "PRODUCT") {
      if (!productCategoryIds.includes(id)) productCategoryIds.push(id);
    } else if (!serviceSpecializationIds.includes(id)) {
      serviceSpecializationIds.push(id);
    }
  }
  return { productCategoryIds, serviceSpecializationIds };
}

export function repairPathSetsForPartnerType(
  partnerType: string | null | undefined,
): RepairPathSet[] {
  if (partnerType === "STORE") return ["products", "services"];
  if (partnerType === "COMPANY") return ["services", "products"];
  return ["services"];
}

export function repairPathSelectionFromDraft(parts: {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  ownDirections?: OwnDirection[];
  extra?: RepairPathExtraItem[];
}): RepairPathSelection {
  const ownDirections = normalizeOwnDirections(parts.ownDirections ?? []);
  const ownIds = ownDirectionIdsSet(ownDirections);
  const lists = stripOwnDirectionIdsFromLists(
    [...parts.productCategoryIds],
    [...parts.serviceSpecializationIds],
    ownIds,
  );
  return {
    ...lists,
    ownDirections,
    extra: [...(parts.extra ?? [])],
  };
}

export function toggleRepairPathId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function repairPathSelectionTotal(selection: RepairPathSelection): number {
  return (
    selection.productCategoryIds.length +
    selection.serviceSpecializationIds.length +
    selection.ownDirections.length +
    selection.extra.length
  );
}

export function deriveNavigatorStageIds(
  index: RepairPathIndex,
  selection: RepairPathSelection,
): string[] {
  const on = new Set<string>();
  for (const id of selection.serviceSpecializationIds) {
    for (const sid of repairPathItemStageIds(index, "services", id)) on.add(sid);
  }
  for (const id of selection.productCategoryIds) {
    for (const sid of repairPathItemStageIds(index, "products", id)) on.add(sid);
  }
  for (const own of selection.ownDirections) {
    const sid = own.stageId?.trim();
    if (sid) on.add(sid);
  }
  return index.stageOrder.filter((id) => on.has(id));
}

export function emitRepairPathChange(
  index: RepairPathIndex,
  selection: RepairPathSelection,
): RepairPathChange {
  const persisted = attachOwnDirectionIdsForPersist(selection);
  return {
    ...persisted,
    navigatorStageIds: deriveNavigatorStageIds(index, selection),
    ownDirections: normalizeOwnDirections(selection.ownDirections),
    extra: [...selection.extra],
  };
}

/** Stage ordinals for status bar (prototype shows numbers, not `L1-n`). */
export function repairPathStageOrdinals(index: RepairPathIndex, stageIds: string[]): number[] {
  const byId = new Map(index.stages.map((s) => [s.id, s.n]));
  return [...new Set(stageIds.map((id) => byId.get(id)).filter((n): n is number => n !== undefined))].sort(
    (a, b) => a - b,
  );
}

export function repairPathSelectionsEqual(a: RepairPathSelection, b: RepairPathSelection): boolean {
  const sort = (xs: string[]) => [...xs].sort();
  return (
    sort(a.productCategoryIds).join() === sort(b.productCategoryIds).join() &&
    sort(a.serviceSpecializationIds).join() === sort(b.serviceSpecializationIds).join() &&
    ownDirectionsEqual(a.ownDirections, b.ownDirections) &&
    sort(a.extra.map((x) => x.id)).join() === sort(b.extra.map((x) => x.id)).join()
  );
}

export type ResolveOwnInputResult =
  | { ok: true; selection: RepairPathSelection; message?: string }
  | { ok: false; error: string };

export function tryAddOwnDirection(input: {
  index: RepairPathIndex;
  selection: RepairPathSelection;
  name: string;
  kind: OwnDirectionKind;
  stageId: string;
}): ResolveOwnInputResult {
  const name = input.name.replace(/\s+/g, " ").trim().slice(0, 60);
  if (name.length < 3) {
    return { ok: false, error: "Напишите название: не короче трёх букв." };
  }
  const set = repairPathGroupForOwn(input.kind);
  const twin = findTaxonomyItemByLabel(input.index, set, name);
  if (twin) {
    const selection = { ...input.selection, ownDirections: [...input.selection.ownDirections] };
    if (set === "products") {
      if (!selection.productCategoryIds.includes(twin)) {
        selection.productCategoryIds = [...selection.productCategoryIds, twin];
      }
    } else if (!selection.serviceSpecializationIds.includes(twin)) {
      selection.serviceSpecializationIds = [...selection.serviceSpecializationIds, twin];
    }
    const label =
      set === "products"
        ? input.index.items.get(`products:${twin}`)?.labelPlain ?? name
        : input.index.items.get(`services:${twin}`)?.labelPlain ?? name;
    const kind = ownKindFromRepairPathSet(set);
    return {
      ok: true,
      selection,
      message: ownMatchedCatalogNotice(kind, label),
    };
  }
  const own = normalizeOwnDirection({
    name,
    stageId: input.stageId,
    kind: input.kind,
    status: "pending",
  });
  if (!own) return { ok: false, error: "Напишите название: не короче трёх букв." };
  if (
    input.selection.ownDirections.some(
      (x) =>
        x.kind === own.kind &&
        x.name.toLocaleLowerCase("ru") === own.name.toLocaleLowerCase("ru"),
    )
  ) {
    return { ok: true, selection: input.selection };
  }
  return {
    ok: true,
    selection: {
      ...input.selection,
      ownDirections: [...input.selection.ownDirections, own],
    },
    message: OWN_ADDED_NOTE,
  };
}

export function createRepairPathIndex(taxonomy: PartnerTaxonomyResponse): RepairPathIndex {
  return buildRepairPathIndex(taxonomy);
}

export { isOwnDirectionPending };