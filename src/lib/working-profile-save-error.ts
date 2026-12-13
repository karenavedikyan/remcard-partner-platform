import type { ApiErrorBody } from "@/lib/api-client";
import { RemcardApiError } from "@/lib/api-client";

function contractErrorMessage(body: ApiErrorBody | null): string | null {
  if (!body || typeof body !== "object") return null;
  const error = typeof body.error === "string" ? body.error.trim() : "";
  if (error) return error;
  const message = typeof body.message === "string" ? body.message.trim() : "";
  return message || null;
}

/** User-visible PATCH / profile save message (`{ error, code }` contract). */
export function workingProfileSaveErrorMessage(
  caught: unknown,
  fallback = "Не удалось сохранить профиль",
): string {
  if (!(caught instanceof RemcardApiError)) return fallback;
  const main = contractErrorMessage(caught.body) || caught.message?.trim() || "";
  return main || fallback;
}