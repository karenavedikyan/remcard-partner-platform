/** Безопасные строки для полей КП, допускающих null в API. */
export function offerStr(value: string | null | undefined): string {
  return typeof value === "string" ? value : "";
}

export function offerTrimmed(value: string | null | undefined): string {
  return offerStr(value).trim();
}