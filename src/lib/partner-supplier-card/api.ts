import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { API_PATHS } from "./constants";
import {
  fixturePatchSupplierCard,
  fixtureSubmitApplication,
  fixtureSupplierStatus,
} from "./fixtures";
import { partnerSuppliersUseFixtures } from "@/lib/partner-catalog-suppliers/constants";
import type { SupplierProfileWire, SupplierStatusWireResponse } from "./types";

export async function fetchSupplierStatus(): Promise<SupplierStatusWireResponse> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureSupplierStatus();
  }
  return remcardFetch<SupplierStatusWireResponse>(API_PATHS.status);
}

export async function submitSupplierApplication(
  body: Record<string, unknown>,
): Promise<{ profile: SupplierProfileWire }> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureSubmitApplication(body);
  }
  return remcardFetch<{ profile: SupplierProfileWire }>(API_PATHS.application, {
    method: "POST",
    body,
  });
}

export async function patchSupplierApplication(
  body: Record<string, unknown>,
): Promise<{ profile: SupplierProfileWire }> {
  if (partnerSuppliersUseFixtures()) {
    return fixtureSubmitApplication(body);
  }
  return remcardFetch<{ profile: SupplierProfileWire }>(API_PATHS.application, {
    method: "PATCH",
    body,
  });
}

/** Немедленное обновление карточки для APPROVED. */
export async function patchSupplierCard(
  body: Record<string, unknown>,
): Promise<{ profile: SupplierProfileWire }> {
  if (partnerSuppliersUseFixtures()) {
    return fixturePatchSupplierCard(body);
  }
  return remcardFetch<{ profile: SupplierProfileWire }>(API_PATHS.card, {
    method: "PATCH",
    body,
  });
}

export function parseSupplierCardApiError(error: unknown): string {
  if (error instanceof RemcardApiError) {
    const code =
      typeof error.body === "object" && error.body && "errorCode" in error.body
        ? String((error.body as { errorCode?: string }).errorCode ?? "")
        : "";
    if (code === "DISPLAY_NAME_TAKEN" || error.status === 409) {
      return error.message || "Такое торговое название уже занято";
    }
    return error.message || "Ошибка сохранения";
  }
  if (error instanceof Error) return error.message;
  return "Ошибка сохранения";
}
