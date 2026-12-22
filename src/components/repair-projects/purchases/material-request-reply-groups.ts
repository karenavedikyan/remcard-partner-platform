import type { MaterialRequestPublicSheetPosition } from "@/lib/repair-projects/purchase-types";

export function groupMaterialRequestPositions(
  positions: MaterialRequestPublicSheetPosition[],
): Array<{ title: string; items: MaterialRequestPublicSheetPosition[] }> {
  const out: Array<{ title: string; items: MaterialRequestPublicSheetPosition[] }> = [];
  for (const p of positions) {
    const g = out.find((x) => x.title === p.group);
    if (g) g.items.push(p);
    else out.push({ title: p.group, items: [p] });
  }
  return out;
}