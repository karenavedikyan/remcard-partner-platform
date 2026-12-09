/** Утилиты мягкой свёрки JSON: обязательные поля и типы, лишние ключи допустимы. */

export function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export function assertRequiredKeys(
  obj: Record<string, unknown>,
  keys: readonly string[],
  label: string,
): void {
  for (const key of keys) {
    if (!(key in obj)) throw new Error(`${label}: missing ${key}`);
  }
}

export function assertStringField(
  obj: Record<string, unknown>,
  key: string,
  label: string,
  { nullable = false }: { nullable?: boolean } = {},
): void {
  const v = obj[key];
  if (v === null && nullable) return;
  if (typeof v !== "string") throw new Error(`${label}: ${key}`);
}

export function assertNumberField(obj: Record<string, unknown>, key: string, label: string): void {
  if (typeof obj[key] !== "number" || !Number.isFinite(obj[key])) {
    throw new Error(`${label}: ${key}`);
  }
}

export function assertBooleanField(obj: Record<string, unknown>, key: string, label: string): void {
  if (typeof obj[key] !== "boolean") throw new Error(`${label}: ${key}`);
}