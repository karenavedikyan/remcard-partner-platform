import { fmt, formatRub } from "@/lib/repair-projects/format";

/** Share percent as in reference statsHtml / doorCalcSummary (navigator repo). */
export function formatDoorCalcSummaryShare(share: number | null | undefined): string {
  if (share == null || !Number.isFinite(share)) return "—";
  return `${Math.round(share)} %`;
}

export function formatDoorCalcSummaryCount(n: number): string {
  return fmt(n);
}

export { formatRub };