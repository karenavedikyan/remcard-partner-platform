import { fmt, formatRub } from "@/lib/repair-projects/format";

/** Server shares are fractions 0..1 (0.5 → 50 %). */
export function formatDoorCalcSummaryShare(share: number): string {
  return `${Math.round(share * 100)} %`;
}

export function formatDoorCalcSummaryShareOptional(
  share: number | null | undefined,
): string | null {
  if (share == null || !Number.isFinite(share)) return null;
  return formatDoorCalcSummaryShare(share);
}

export function formatDoorCalcSummaryCount(n: number): string {
  return fmt(n);
}

export { formatRub };