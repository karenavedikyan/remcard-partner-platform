import type {
  OwnDirectionKind,
  PartnerTaxonomyItem,
  PartnerTaxonomyPath,
  PartnerTaxonomyPathStage,
  PartnerTaxonomyResponse,
} from "@/lib/types";
import { normRepairPathSearch } from "@/lib/repair-path/search";
export type RepairPathSet = "products" | "services";

export type IndexedRepairPathItem = {
  set: RepairPathSet;
  item: PartnerTaxonomyItem;
  stageIds: string[];
  blockId: string;
  searchText: string;
  labelPlain: string;
};

export type RepairPathBlockView = {
  id: string;
  label: string;
  icon: string;
  set: RepairPathSet;
  itemIds: string[];
};

/** Stage row for picker UI (contract path + local icon). */
export type RepairPathStageView = PartnerTaxonomyPathStage & {
  icon: string;
  /** Alias for `n` in legacy picker markup. */
  ordinal: number;
  /** Alias for `title`. */
  label: string;
  /** Alias for `hint`. */
  subtitle: string;
};

export type RepairPathIndex = {
  path: PartnerTaxonomyPath;
  stages: RepairPathStageView[];
  stageOrder: string[];
  blocksBySet: Record<RepairPathSet, RepairPathBlockView[]>;
  items: Map<string, IndexedRepairPathItem>;
  pathItemIds: Set<string>;
};

const DEFAULT_STAGE_ICONS = [
  "stethoscope",
  "pencil-ruler",
  "file-check",
  "shovel",
  "hammer",
  "brick-wall",
  "house",
  "zap",
  "paint-roller",
  "paintbrush",
  "sofa",
  "badge-check",
] as const;

function stripEmojiPrefix(label: string): string {
  return label.replace(/^[\p{Extended_Pictographic}\s]+/u, "").trim() || label.trim();
}

function fallbackPath(taxonomy: PartnerTaxonomyResponse): PartnerTaxonomyPath {
  const stages: PartnerTaxonomyPathStage[] = taxonomy.stages.map((stage, n) => ({
    id: stage.id,
    n,
    title: stripEmojiPrefix(stage.label),
    hint: "",
  }));
  return { stages, serviceBlocks: [], productBlocks: [] };
}

function stageViews(path: PartnerTaxonomyPath): RepairPathStageView[] {
  return [...path.stages]
    .sort((a, b) => a.n - b.n)
    .map((stage) => ({
      ...stage,
      icon: DEFAULT_STAGE_ICONS[stage.n] ?? "route",
      ordinal: stage.n,
      label: stage.title,
      subtitle: stage.hint,
    }));
}

function itemStageIds(
  item: PartnerTaxonomyItem,
  stageOrder: string[],
): string[] {
  if (item.allStages) return [...stageOrder];
  const ids = item.stageIds ?? [];
  return stageOrder.filter((id) => ids.includes(id));
}

function searchTextForItem(item: PartnerTaxonomyItem): string {
  const label = stripEmojiPrefix(item.label);
  const kw = item.keywords?.trim() ?? "";
  return `${label} ${kw}`.trim();
}

function blockIdFromPath(
  path: PartnerTaxonomyPath,
  set: RepairPathSet,
  itemId: string,
  itemBlockId: string | undefined,
  itemListedInPath: boolean,
): string {
  const blocks = set === "products" ? path.productBlocks : path.serviceBlocks;
  for (const block of blocks) {
    if (block.itemIds.includes(itemId)) return block.id;
  }
  if (itemBlockId && blocks.some((b) => b.id === itemBlockId)) {
    return itemBlockId;
  }
  if (itemListedInPath) {
    return `${set}-other`;
  }
  return blocks[0]?.id ?? `${set}-other`;
}

function blockViewsForSet(
  set: RepairPathSet,
  path: PartnerTaxonomyPath,
  items: IndexedRepairPathItem[],
  pathItemIds: Set<string>,
): RepairPathBlockView[] {
  const blockDefs = set === "products" ? path.productBlocks : path.serviceBlocks;
  const used = new Set<string>();
  const views: RepairPathBlockView[] = blockDefs.map((b) => {
    const rowsInBlock = items.filter((row) => row.set === set && row.blockId === b.id);
    const order = new Map(b.itemIds.map((id, index) => [id, index]));
    const listed = b.itemIds
      .map((id) => rowsInBlock.find((row) => row.item.id === id))
      .filter((row): row is IndexedRepairPathItem => row != null);
    const trailing = rowsInBlock
      .filter((row) => !order.has(row.item.id))
      .map((row) => row.item.id);
    const itemIds = [...listed.map((row) => row.item.id), ...trailing];
    itemIds.forEach((id) => used.add(id));
    return { id: b.id, label: b.label, icon: b.icon, set, itemIds };
  });
  const rest = items
    .filter((row) => row.set === set && pathItemIds.has(row.item.id) && !used.has(row.item.id))
    .map((row) => row.item.id);
  if (rest.length) {
    views.push({
      id: `${set}-other`,
      label: "Другое",
      icon: "route",
      set,
      itemIds: rest,
    });
  }
  return views.filter((b) => b.itemIds.length > 0);
}

export function buildRepairPathIndex(taxonomy: PartnerTaxonomyResponse): RepairPathIndex {
  const rawPath = taxonomy.path ?? fallbackPath(taxonomy);
  const path: PartnerTaxonomyPath = {
    stages: rawPath.stages ?? [],
    serviceBlocks: rawPath.serviceBlocks ?? [],
    productBlocks: rawPath.productBlocks ?? [],
  };
  const stages = stageViews(path);
  const stageOrder = stages.map((s) => s.id);
  const items = new Map<string, IndexedRepairPathItem>();
  const pathItemIds = new Set<string>();

  const pathItemIdSet = new Set<string>([
    ...path.serviceBlocks.flatMap((b) => b.itemIds),
    ...path.productBlocks.flatMap((b) => b.itemIds),
  ]);

  const ingest = (set: RepairPathSet, list: PartnerTaxonomyItem[]) => {
    for (const item of list) {
      if (item.offered === false) continue;
      const listedInPath = pathItemIdSet.has(item.id);
      const stageIds = itemStageIds(item, stageOrder);
      const blockId = blockIdFromPath(path, set, item.id, item.blockId, listedInPath);
      const row: IndexedRepairPathItem = {
        set,
        item,
        stageIds,
        blockId,
        searchText: searchTextForItem(item),
        labelPlain: stripEmojiPrefix(item.label),
      };
      items.set(`${set}:${item.id}`, row);
      if (listedInPath || path.serviceBlocks.length + path.productBlocks.length === 0) {
        pathItemIds.add(item.id);
      }
    }
  };

  ingest("services", taxonomy.services);
  ingest("products", taxonomy.products);

  const indexed = [...items.values()];
  return {
    path,
    stages,
    stageOrder,
    blocksBySet: {
      services: blockViewsForSet("services", path, indexed, pathItemIds),
      products: blockViewsForSet("products", path, indexed, pathItemIds),
    },
    items,
    pathItemIds,
  };
}

export function repairPathItem(
  index: RepairPathIndex,
  set: RepairPathSet,
  id: string,
): IndexedRepairPathItem | undefined {
  return index.items.get(`${set}:${id}`);
}

export function repairPathItemStageIds(
  index: RepairPathIndex,
  set: RepairPathSet,
  id: string,
): string[] {
  return repairPathItem(index, set, id)?.stageIds ?? [];
}

export function findTaxonomyItemByLabel(
  index: RepairPathIndex,
  set: RepairPathSet,
  name: string,
): string | null {
  const target = normRepairPathSearch(name);
  if (!target) return null;
  for (const row of index.items.values()) {
    if (row.set !== set) continue;
    if (normRepairPathSearch(row.labelPlain) === target) return row.item.id;
  }
  return null;
}

export function repairPathStageById(
  index: RepairPathIndex,
  stageId: string,
): RepairPathStageView | undefined {
  return index.stages.find((s) => s.id === stageId);
}

export function repairPathBlock(
  index: RepairPathIndex,
  set: RepairPathSet,
  blockId: string,
): RepairPathBlockView | undefined {
  return index.blocksBySet[set].find((b) => b.id === blockId);
}

export function repairPathGroupForOwn(kind: OwnDirectionKind): RepairPathSet {
  return kind === "PRODUCT" ? "products" : "services";
}