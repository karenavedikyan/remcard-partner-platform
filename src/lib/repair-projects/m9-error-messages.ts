import { RemcardApiError } from "@/lib/api-client";
import { remcardApiErrorCode } from "@/lib/repair-projects/remcard-api-error-code";
import { repairProjectImportErrorMessage } from "@/lib/repair-projects/transfer-logic";

export function repairProjectImportErrorFromCaught(caught: unknown): string {
  const code = remcardApiErrorCode(caught);
  const mapped = code ? repairProjectImportErrorMessage(code, "") : "";
  if (mapped) return mapped;
  if (caught instanceof RemcardApiError && caught.message.trim()) return caught.message;
  return "Не удалось загрузить проект.";
}

export function repairProjectApiErrorMessage(caught: unknown, fallback: string): string {
  if (caught instanceof RemcardApiError && caught.message.trim()) return caught.message;
  return fallback;
}