import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { modelOnlyIssueNophoto } from "./models";
import type { ModelStatusCode, PartnerCatalogModel } from "./types";

export const SHOW_WITHOUT_PHOTO_BATCH_LIMIT = 200;

export type ShowWithoutPhotoSkipReason =
  | "has_photo"
  | "no_price"
  | "below_purchase"
  | "not_found";

export type ShowWithoutPhotoBatchResponse = {
  ok?: boolean;
  updated: number;
  skipped: { modelId: string; reason: ShowWithoutPhotoSkipReason | string }[];
};

const REASON_MESSAGES: Record<string, string> = {
  has_photo: "у модели уже есть фото",
  no_price: "не задана цена для сайта",
  below_purchase: "цена ниже закупки",
  not_found: "модель не найдена",
};

export function showWithoutPhotoSkipReasonLabel(reason: string): string {
  return REASON_MESSAGES[reason] ?? reason;
}

export function formatBulkShowWithoutPhotoNotice(
  enable: boolean,
  updated: number,
  skipped: number,
): string {
  if (enable) {
    return `На сайте с заглушкой: ${updated} ${modelWord(updated)}. Пропущено ${skipped}: у них есть фото, нет цены или цена ниже закупки`;
  }
  return `Убрано с сайта: ${updated} ${modelWord(updated)}. Пропущено ${skipped}.`;
}

function modelWord(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "модель";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "модели";
  return "моделей";
}

export function parseShowWithoutPhotoError(error: unknown): string {
  if (error instanceof RemcardApiError) {
    const code = String(error.body?.code ?? error.body?.error ?? "").trim();
    if (code && REASON_MESSAGES[code]) return REASON_MESSAGES[code]!;
    if (error.message.trim()) return error.message.trim();
  }
  return "Не удалось изменить публикацию на сайте";
}

export async function patchPartnerCatalogShowWithoutPhoto(
  modelId: string,
  showWithoutPhoto: boolean,
): Promise<void> {
  await remcardFetch(`/api/pro/organization/partner-products/models/${encodeURIComponent(modelId)}`, {
    method: "PATCH",
    body: JSON.stringify({ showWithoutPhoto }),
  });
}

/** Demo/fixture path without navigator API. */
export function applyLocalShowWithoutPhoto(
  models: PartnerCatalogModel[],
  ids: string[],
  enable: boolean,
): PartnerCatalogModel[] {
  const idSet = new Set(ids);
  return models.map((m) => {
    if (!idSet.has(m.id)) return m;
    if (enable) {
      if (!modelOnlyIssueNophoto(m) || m.cabinetStatus === "placeholder") return m;
      const cabinetStatus: ModelStatusCode = "placeholder";
      return { ...m, cabinetStatus, showWithoutPhoto: true, onSite: true };
    }
    if (m.cabinetStatus !== "placeholder" && !m.showWithoutPhoto) return m;
    return { ...m, cabinetStatus: "nophoto", showWithoutPhoto: false, onSite: false };
  });
}

export function countEligibleShowWithoutPhoto(
  models: PartnerCatalogModel[],
  ids: string[],
): number {
  const idSet = new Set(ids);
  return models.filter((m) => idSet.has(m.id) && modelOnlyIssueNophoto(m)).length;
}

export function countEligibleRemoveWithoutPhoto(
  models: PartnerCatalogModel[],
  ids: string[],
): number {
  const idSet = new Set(ids);
  return models.filter((m) => idSet.has(m.id) && m.cabinetStatus === "placeholder").length;
}

export async function batchPartnerCatalogShowWithoutPhoto(
  modelIds: string[],
  showWithoutPhoto: boolean,
): Promise<{ updated: number; skippedCount: number }> {
  let updated = 0;
  let skippedCount = 0;
  const unique = [...new Set(modelIds)];
  for (let offset = 0; offset < unique.length; offset += SHOW_WITHOUT_PHOTO_BATCH_LIMIT) {
    const chunk = unique.slice(offset, offset + SHOW_WITHOUT_PHOTO_BATCH_LIMIT);
    const res = await remcardFetch<ShowWithoutPhotoBatchResponse>(
      "/api/pro/organization/partner-products/show-without-photo",
      {
        method: "PATCH",
        body: JSON.stringify({ modelIds: chunk, showWithoutPhoto }),
      },
    );
    updated += res.updated ?? 0;
    skippedCount += res.skipped?.length ?? 0;
  }
  return { updated, skippedCount };
}