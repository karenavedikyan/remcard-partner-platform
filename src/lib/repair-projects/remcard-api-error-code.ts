import { RemcardApiError } from "@/lib/api-client";

/** Код ошибки API (errorCode), не HTTP-обёртка code вроде BAD_REQUEST. */
export function remcardApiErrorCode(err: unknown): string | undefined {
  if (!(err instanceof RemcardApiError)) return undefined;
  const body = err.body;
  if (!body) return undefined;
  if (typeof body.errorCode === "string" && body.errorCode.trim()) {
    return body.errorCode.trim();
  }
  if (typeof body.code === "string" && body.code.trim() && body.code !== "BAD_REQUEST") {
    return body.code.trim();
  }
  return undefined;
}