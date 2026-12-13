import type {
  OwnDirection,
  OwnDirectionKind,
  OwnMatchedItem,
  PatchOwnDirection,
  ProProfileResponse,
  WorkingProfileDto,
} from "@/lib/types";
import type { ProfileDraft } from "@/lib/profile-save";
import { ownMatchedCatalogNotice } from "@/lib/own-direction-notices";

const OWN_NAME_MAX = 60;

export const OWN_PENDING_MARK = "на проверке";

export const DEFAULT_OWN_DIRECTION_POOL_PERCENT = 10;

export const OWN_DIRECTION_ID_PREFIX = "own-";

export function isOwnDirectionCategoryId(category: string): boolean {
  return category.startsWith(OWN_DIRECTION_ID_PREFIX);
}

export function ownDirectionCategoryId(d: OwnDirection): string {
  const id = d.id?.trim();
  if (id) return id;
  return "";
}

export function ownDirectionLabelForCategory(
  categoryId: string,
  ownDirections: OwnDirection[],
): string | null {
  const hit = ownDirections.find((d) => d.id === categoryId);
  return hit?.name ?? null;
}

export function isOwnDirectionPending(status: string | undefined | null): boolean {
  const k = (status ?? "pending").trim().toLowerCase();
  return k === "pending" || k === "";
}

export function isOwnDirectionPendingForCategory(
  categoryId: string,
  ownDirections: OwnDirection[],
): boolean {
  const hit = ownDirections.find((d) => d.id === categoryId);
  return hit ? isOwnDirectionPending(hit.status) : false;
}

export function ownDirectionKindLabel(kind: OwnDirectionKind): string {
  return kind === "PRODUCT" ? "Товар" : "Услуга";
}

export function normalizeOwnDirectionKind(value: unknown): OwnDirectionKind {
  const raw = String(value ?? "").toUpperCase();
  if (raw === "PRODUCT" || raw === "product") return "PRODUCT";
  return "SERVICE";
}

export function repairPathSetForOwnKind(kind: OwnDirectionKind): "products" | "services" {
  return kind === "PRODUCT" ? "products" : "services";
}

export function ownKindFromRepairPathSet(set: "products" | "services"): OwnDirectionKind {
  return set === "products" ? "PRODUCT" : "SERVICE";
}

export function normalizeOwnDirection(raw: unknown): OwnDirection | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const name = String(o.name ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, OWN_NAME_MAX);
  if (name.length < 2) return null;
  const stageRaw = o.stageId ?? o.stage ?? "";
  const stageId = String(stageRaw).trim() || null;
  const id = typeof o.id === "string" && o.id.trim() ? o.id.trim() : undefined;
  const status =
    typeof o.status === "string" && o.status.trim()
      ? o.status.trim()
      : o.pending === false
        ? "approved"
        : "pending";
  return {
    id,
    kind: normalizeOwnDirectionKind(o.kind ?? o.group),
    name,
    status,
    stageId,
  };
}

export function normalizeOwnDirections(list: unknown): OwnDirection[] {
  if (!Array.isArray(list)) return [];
  const out: OwnDirection[] = [];
  for (const row of list) {
    const item = normalizeOwnDirection(row);
    if (!item) continue;
    const dup = out.some(
      (x) =>
        x.kind === item.kind &&
        x.name.toLocaleLowerCase("ru") === item.name.toLocaleLowerCase("ru"),
    );
    if (!dup) out.push(item);
  }
  return out;
}

export function ownDirectionsFromProfile(profile: ProProfileResponse): OwnDirection[] {
  return normalizeOwnDirections(profile.ownDirections ?? []);
}

export function ownDirectionKey(d: OwnDirection): string {
  if (d.id?.trim()) return `id:${d.id.trim()}`;
  return `${d.kind}\0${d.name.toLocaleLowerCase("ru")}`;
}

export function ownDirectionsEqual(a: OwnDirection[], b: OwnDirection[]): boolean {
  if (a.length !== b.length) return false;
  const left = [...a].map(ownDirectionKey).sort();
  const right = [...b].map(ownDirectionKey).sort();
  return left.every((k, i) => k === right[i]);
}

export function serializeOwnDirectionsList(list: OwnDirection[]): PatchOwnDirection[] {
  return normalizeOwnDirections(list).map((d) => {
    const row: PatchOwnDirection = { kind: d.kind };
    if (d.id?.trim()) row.id = d.id.trim();
    if (d.name.trim()) row.name = d.name.trim();
    if (d.stageId !== undefined) row.stageId = d.stageId;
    return row;
  });
}

export function serializeOwnDirectionsPatch(draft: ProfileDraft): PatchOwnDirection[] {
  return serializeOwnDirectionsList(draft.ownDirections ?? []);
}

export function normalizeOwnMatchedItem(raw: unknown): OwnMatchedItem | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const name = String(o.name ?? "").trim();
  const id = String(o.id ?? "").trim();
  const label = String(o.label ?? "").trim();
  const kind = normalizeOwnDirectionKind(o.kind);
  if (!name || !id) return null;
  return { name, kind, id, label: label || id };
}

export function normalizeOwnMatched(list: unknown): OwnMatchedItem[] {
  if (!Array.isArray(list)) return [];
  const out: OwnMatchedItem[] = [];
  for (const row of list) {
    const item = normalizeOwnMatchedItem(row);
    if (item) out.push(item);
  }
  return out;
}

export function pickOwnMatchedFromWire(
  wire: Record<string, unknown> | null | undefined,
): OwnMatchedItem[] {
  if (!wire || typeof wire !== "object") return [];
  return normalizeOwnMatched(wire.ownMatched);
}

export function ownMatchedSaveNotice(matched: OwnMatchedItem[]): string {
  return matched.map((row) => ownMatchedCatalogNotice(row.kind, row.label)).join(" ");
}

export function mergeProfileAfterOwnMatched(
  profile: ProProfileResponse,
  matched: OwnMatchedItem[],
): ProProfileResponse {
  if (!matched.length) return profile;
  const w = profile.workingProfile;
  if (!w) return profile;
  const services = new Set(w.serviceSpecializationIds ?? []);
  const products = new Set(w.productCategoryIds ?? []);
  const effServices = new Set(w.effectiveServiceSpecializationIds ?? services);
  const effProducts = new Set(w.effectiveProductCategoryIds ?? products);
  let ownDirections = normalizeOwnDirections(profile.ownDirections);
  for (const row of matched) {
    if (row.kind === "PRODUCT") {
      products.add(row.id);
      effProducts.add(row.id);
    } else {
      services.add(row.id);
      effServices.add(row.id);
    }
    const normName = row.name.trim().toLocaleLowerCase("ru");
    ownDirections = ownDirections.filter(
      (d) => d.name.trim().toLocaleLowerCase("ru") !== normName,
    );
  }
  return {
    ...profile,
    ownDirections,
    ownMatched: matched,
    workingProfile: {
      ...w,
      serviceSpecializationIds: [...services],
      effectiveServiceSpecializationIds: [...effServices],
      effectiveProductCategoryIds: [...effProducts],
      productCategoryIds: [...products],
    },
  };
}

/** @deprecated Use ownDirectionsFromProfile */
export function effectiveOwnDirectionsFromWorking(
  _w?: WorkingProfileDto | null,
  profile?: ProProfileResponse | null,
): OwnDirection[] {
  if (profile) return ownDirectionsFromProfile(profile);
  return [];
}