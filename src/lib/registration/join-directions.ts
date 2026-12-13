import { remcardFetch, RemcardApiError } from "@/lib/api-client";
import { repairPathSelectionTotal, repairPathSelectionFromDraft } from "@/lib/repair-path/selection";
import { serializeOwnDirectionsList } from "@/lib/own-directions";
import type { OwnDirection } from "@/lib/types";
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
    ownDirections?: OwnDirection[];
  },
): boolean {
  const selection = repairPathSelectionFromDraft({
    productCategoryIds:
      kind === "specialist" ? [] : (fields.productCategoryIds ?? []),
    serviceSpecializationIds: fields.serviceSpecializationIds ?? [],
    ownDirections: fields.ownDirections ?? [],
  });
  return repairPathSelectionTotal(selection) > 0;
}

export function registrationDirectionsValidationError(
  kind: RegistrationKind | "" | null | undefined,
  fields: {
    productCategoryIds?: string[];
    serviceSpecializationIds?: string[];
    ownDirections?: OwnDirection[];
  },
): string {
  if (registrationDirectionsSelected(kind, fields)) return "";
  if (kind === "specialist") {
    return "Выберите хотя бы одну специальность.";
  }
  return REGISTRATION_DIRECTIONS_REQUIRED_MESSAGE;
}

/**
 * Same working-profile payload shape as profile save (`productCategoryIds` / `serviceSpecializationIds`).
 * Soft-fail path: caller must not break registration if this throws.
 */
export async function persistRegistrationWorkingDirections(input: {
  productCategoryIds: string[];
  serviceSpecializationIds: string[];
  ownDirections?: OwnDirection[];
}): Promise<void> {
  const body: Record<string, unknown> = {
    productCategoryIds: [...input.productCategoryIds],
    serviceSpecializationIds: [...input.serviceSpecializationIds],
  };
  if (input.ownDirections?.length) {
    body.ownDirections = serializeOwnDirectionsList(input.ownDirections);
  }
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
  "Отметьте хотя бы один товар или услугу.";

export const REGISTRATION_DIRECTIONS_SAVE_FAILED_MESSAGE =
  "Регистрация завершена, но направления не сохранились. Укажите их в профиле — без них сертификаты и приглашения недоступны.";