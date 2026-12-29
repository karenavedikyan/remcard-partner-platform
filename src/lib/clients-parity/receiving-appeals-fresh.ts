import type {
  ReceivingAppealListRow,
  ReceivingAppealsListResponse,
} from "@/lib/clients-parity/receiving-appeals-api";

export function parseAppealFreshFromWire(raw: unknown): boolean | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const fresh = (raw as { fresh?: unknown }).fresh;
  return typeof fresh === "boolean" ? fresh : undefined;
}

export function parseReceivingAppealsFreshCount(wire: unknown): number | undefined {
  if (!wire || typeof wire !== "object") return undefined;
  const envelope = wire as { freshCount?: unknown; data?: { freshCount?: unknown } };
  const raw = envelope.freshCount ?? envelope.data?.freshCount;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) return undefined;
  return Math.trunc(raw);
}

/** Client list sort: keep server fresh block on top; only sort the rest by updatedAt. */
export function sortReceivingAppealsClientSide<T extends Pick<ReceivingAppealListRow, "fresh" | "updatedAt">>(
  rows: T[],
): T[] {
  const fresh: T[] = [];
  const rest: T[] = [];
  for (const row of rows) {
    if (row.fresh) fresh.push(row);
    else rest.push(row);
  }
  rest.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return [...fresh, ...rest];
}

export function resolvedReceivingAppealsFreshCount(
  data: Pick<ReceivingAppealsListResponse, "freshCount" | "appeals" | "profAppeals">,
): number {
  if (typeof data.freshCount === "number" && Number.isFinite(data.freshCount)) {
    return Math.max(0, Math.trunc(data.freshCount));
  }
  const rows = data.profAppeals ?? data.appeals;
  return rows.filter((row) => row.fresh).length;
}
