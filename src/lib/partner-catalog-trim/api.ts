import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import {
  partnerTrimUseFixtures,
  TRIM_KITS_LIST_PATH,
  trimKitDetailPath,
} from "./constants";
import { fixtureSaveTrimKit, fixtureTrimKits } from "./fixtures";
import type { TrimKitSaveBody, TrimKitSaveResponse, TrimKitsWireResponse } from "./types";

/** Вкладка «Погонаж» — при успешном GET trim-kits (управление каталогом). */
function trimTabHasContent(res: TrimKitsWireResponse): boolean {
  return res.kits.length > 0 || (res.oneC?.doors?.length ?? 0) > 0;
}

export async function probePartnerTrimTab(): Promise<boolean> {
  if (partnerTrimUseFixtures()) return true;
  try {
    const res = await remcardFetch<TrimKitsWireResponse>(TRIM_KITS_LIST_PATH);
    return trimTabHasContent(res);
  } catch (error) {
    if (error instanceof RemcardApiError && (error.status === 403 || error.status === 404)) {
      return false;
    }
    return false;
  }
}

export async function fetchPartnerTrimKits(): Promise<TrimKitsWireResponse> {
  if (partnerTrimUseFixtures()) {
    return fixtureTrimKits();
  }
  return remcardFetch<TrimKitsWireResponse>(TRIM_KITS_LIST_PATH);
}

export async function savePartnerTrimKit(
  id: string,
  body: TrimKitSaveBody,
): Promise<TrimKitSaveResponse> {
  if (partnerTrimUseFixtures()) {
    return fixtureSaveTrimKit(id, body);
  }
  return remcardFetch<TrimKitSaveResponse>(trimKitDetailPath(id), {
    method: "PUT",
    body: JSON.stringify(body),
  });
}