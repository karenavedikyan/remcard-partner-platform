import { remcardFetch } from "@/lib/api-client";
import { resolveCatalogMediaUrl } from "@/lib/partner-1c-catalog/catalog-media-url";
import type { DoorCatalogModel, DoorCatalogSection, DoorOpening, BladeGridRow } from "./types";

export const PARTNER_DOOR_MODELS_PATH =
  "/api/pro/organization/partner-products/door-models";

export type PartnerDoorModelsWireModel = {
  id: string;
  doorKey?: string;
  name: string;
  maker: string;
  color: string;
  colors?: string[];
  coat?: string;
  trimType?: string;
  photoUrl?: string | null;
  price: number;
  purchasePrice?: number | null;
  blades: BladeGridRow[] | null;
  leafHeightMm?: number | null;
  dobors?: number[];
  section: DoorCatalogSection;
};

export type PartnerDoorModelsResponse = {
  models: PartnerDoorModelsWireModel[];
};

export function parsePartnerDoorModelsResponse(
  payload: PartnerDoorModelsResponse | null | undefined,
): DoorCatalogModel[] {
  const rows = payload?.models;
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row) => row && typeof row.id === "string" && row.id.length > 0)
    .map((row) => normalizePartnerDoorModel(row));
}

function normalizePartnerDoorModel(row: PartnerDoorModelsWireModel): DoorCatalogModel {
  const section: DoorCatalogSection = row.section === "entry" ? "entry" : "inter";
  const photoUrl = row.photoUrl
    ? resolveCatalogMediaUrl(row.photoUrl) ?? row.photoUrl
    : null;
  const colors = Array.isArray(row.colors)
    ? row.colors.filter((c): c is string => typeof c === "string" && c.length > 0)
    : [];
  const blades = normalizeBlades(row.blades);
  const leafHeightMm =
    row.leafHeightMm == null
      ? null
      : typeof row.leafHeightMm === 'number' && Number.isFinite(row.leafHeightMm)
        ? row.leafHeightMm
        : null;
  const dobors = Array.isArray(row.dobors)
    ? row.dobors.filter((n): n is number => typeof n === "number" && Number.isFinite(n))
    : undefined;
  const coat = typeof row.coat === "string" ? row.coat : "";
  const trimType = typeof row.trimType === "string" ? row.trimType.trim() : "";
  const doorKey = typeof row.doorKey === "string" && row.doorKey.trim() ? row.doorKey.trim() : undefined;
  return {
    id: row.id,
    doorKey,
    name: row.name ?? "",
    maker: row.maker ?? "",
    color: row.color || colors[0] || "#e9e4da",
    colors: colors.length ? colors : undefined,
    coat,
    trimType: trimType || undefined,
    photoUrl,
    price: typeof row.price === "number" && Number.isFinite(row.price) ? row.price : 0,
    purchasePrice:
      row.purchasePrice === null || row.purchasePrice === undefined
        ? null
        : typeof row.purchasePrice === "number" && Number.isFinite(row.purchasePrice)
          ? row.purchasePrice
          : null,
    blades,
    leafHeightMm,
    dobors: dobors?.length ? dobors : undefined,
    section,
  };
}

function normalizeBlades(blades: BladeGridRow[] | null | undefined): BladeGridRow[] | null {
  if (!Array.isArray(blades) || !blades.length) return null;
  const out: BladeGridRow[] = [];
  for (const b of blades) {
    if (!b || typeof b.w !== "number" || typeof b.from !== "number") continue;
    out.push({
      w: b.w,
      from: b.from,
      to: typeof b.to === "number" ? b.to : undefined,
    });
  }
  return out.length ? out : null;
}

/** Models on step 3: межкомнатные проёмы — section inter, входные — entry. */
export function filterDoorCatalogForOpenings(
  models: DoorCatalogModel[],
  openings: DoorOpening[],
): DoorCatalogModel[] {
  const sections = new Set<DoorCatalogSection>();
  for (const o of openings) {
    if (o.type === "inter") sections.add("inter");
    if (o.type === "entry") sections.add("entry");
  }
  if (!sections.size) return models;
  return models.filter((m) => sections.has(m.section ?? "inter"));
}

export async function fetchPartnerDoorModels(): Promise<DoorCatalogModel[]> {
  const payload = await remcardFetch<PartnerDoorModelsResponse>(PARTNER_DOOR_MODELS_PATH);
  return parsePartnerDoorModelsResponse(payload);
}