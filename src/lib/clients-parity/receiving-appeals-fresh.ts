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

/** Client list sort — mirror server: fresh first, then updatedAt desc, then id desc. */
export function sortReceivingAppealsClientSide<
  T extends Pick<ReceivingAppealListRow, "fresh" | "updatedAt" | "id">,
>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const freshA = a.fresh ? 1 : 0;
    const freshB = b.fresh ? 1 : 0;
    if (freshA !== freshB) return freshB - freshA;
    const tA = new Date(a.updatedAt).getTime();
    const tB = new Date(b.updatedAt).getTime();
    if (tA !== tB) return tB - tA;
    return b.id.localeCompare(a.id);
  });
}

export function resolvedReceivingAppealsFreshCount(
  data: Pick<ReceivingAppealsListResponse, "freshCount">,
): number | undefined {
  if (typeof data.freshCount !== "number" || !Number.isFinite(data.freshCount)) return undefined;
  return Math.max(0, Math.trunc(data.freshCount));
}
