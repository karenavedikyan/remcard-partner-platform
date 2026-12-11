import { remcardFetch, RemcardApiError } from "@/lib/api-client";
import {
  workModeDraftFromServiceIds,
  workModeDraftIsValid,
  workModeDraftValidationError,
} from "@/lib/work-mode-picker";
import type { RegistrationKind } from "./types";

/** Categories step applies only to company, store, and specialist — not agent or employee. */
export function registrationKindHasDirectionsStep(
  kind: RegistrationKind | "" | null | undefined,
): boolean {
  return kind === "specialist" || kind === "store" || kind === "company";
}

export function registrationDirectionsSelected(
  kind: RegistrationKind | "" | null | undefined,
  fields: {
    productCategoryIds?: string[];
    serviceSpecializationIds?: string[];
  },
): boolean {
  if (kind === "specialist") {
    return workModeDraftIsValid(
      workModeDraftFromServiceIds(fields.serviceSpecializationIds ?? []),
    );
  }
  return (
    (fields.productCategoryIds?.length ?? 0) > 0 ||
    (fields.serviceSpecializationIds?.length ?? 0) > 0
  );
}

export function registrationDirectionsValidationError(
  kind: RegistrationKind | "" | null | undefined,
  fields: {
    productCategoryIds?: string[];
    serviceSpecializationIds?: string[];
  },
): string {
  if (kind === "specialist") {
    return workModeDraftValidationError(
      workModeDraftFromServiceIds(fields.serviceSpecializationIds ?? []),
    );
  }
  if (!registrationDirectionsSelected(kind, fields)) {
    return REGISTRATION_DIRECTIONS_REQUIRED_MESSAGE;
  }
  return "";
}

/**
 * Same working-profile payload shape as profile save (`productCategoryIds` / `serviceSpecializationIds`).
 * Soft-fail path: caller must not break registration if this throws.
 */
export async function persistRegistrationWorkingDirections(input: {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
}): Promise<void> {
  const body: Record<string, unknown> = {
    productCategoryIds: [...input.productCategoryIds],
    serviceSpecializationIds: [...input.serviceSpecializationIds],
  };
  try {
    await remcardFetch("/api/pro/profile", { method: "PATCH", body });
  } catch (caught) {
    if (caught instanceof RemcardApiError) throw caught;
    throw new RemcardApiError(
      500,
      "Не удалось сохранить направления. Укажите их в профиле.",
      null,
    );
  }
}

export const REGISTRATION_DIRECTIONS_REQUIRED_MESSAGE =
  "Выберите хотя бы одно направление, чтобы продолжить.";

export const REGISTRATION_DIRECTIONS_SAVE_FAILED_MESSAGE =
  "Регистрация завершена, но направления не сохранились. Укажите их в профиле — без них сертификаты и приглашения недоступны.";
