/**
 * One-time login link key from the messenger bot («Войти в кабинет»).
 * Never log the raw key; keep it only in memory / request body.
 */

/** Opaque URL-safe token from the bot deep link (not the 6-digit OTP). */
const LOGIN_KEY_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

export function sanitizeLoginKey(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (!LOGIN_KEY_PATTERN.test(trimmed)) return null;
  return trimmed;
}

export type VerifyLoginPayload =
  | { code: string; entrySite: "prof" }
  | { loginKey: string; entrySite: "prof" };

export function buildVerifyCodeBody(code: string): VerifyLoginPayload {
  return { code, entrySite: "prof" };
}

export function buildVerifyLoginKeyBody(loginKey: string): VerifyLoginPayload {
  return { loginKey, entrySite: "prof" };
}

/** Strip loginKey from the address bar without a navigation round-trip that re-triggers verify. */
export function stripLoginKeyFromSearch(search: string): string {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  params.delete("loginKey");
  const next = params.toString();
  return next ? `?${next}` : "";
}

export function mapLoginKeyError(
  status: number,
  body: { error?: string; message?: string; retryAfter?: number } | null,
): string {
  if (status === 429) {
    const retry = body?.retryAfter;
    if (typeof retry === "number" && retry > 0) {
      return `Слишком много попыток. Повторите через ${retry} сек.`;
    }
    return "Слишком много попыток. Подождите и повторите.";
  }
  if (status === 401) {
    const detail = body?.error ?? body?.message ?? "";
    if (/другого кабинета|другого сайта|entrySite|другой сайт/i.test(detail)) {
      return detail;
    }
    return "Ссылка для входа недействительна или уже использована. Запросите новый код.";
  }
  if (status === 404) {
    return "Ссылка для входа недействительна. Запросите новый код в боте.";
  }
  if (status === 403) {
    return "Аккаунт заблокирован.";
  }
  if (status === 0) {
    return "Не удалось связаться с сервером. Проверьте соединение.";
  }
  if (status >= 500) {
    return "Временная ошибка сервера. Попробуйте позже.";
  }
  return body?.error ?? body?.message ?? "Не удалось выполнить вход по ссылке.";
}
