import { encodeOfferPayload } from "@/lib/doorCalculator/offer";
import type { OfferPayload, OfferServiceRow } from "@/lib/doorCalculator/types";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
function qtyLabel(qty: number, unit: string): string {
  const q =
    Math.round(qty * 100) % 100 === 0
      ? String(Math.round(qty))
      : String(Math.round(qty * 100) / 100).replace(".", ",");
  const u = unit.trim();
  return u ? `${q} ${u}` : q;
}

function taskServiceRows(item: OrganizationCalcCrewTaskListItem): OfferServiceRow[] {
  return item.works.map((w) => ({
    name: w.name,
    qty: w.qty,
    unit: w.unit,
    qtyLabel: qtyLabel(w.qty, w.unit),
    price: w.price,
    sum: Math.round(w.qty * w.price),
    kind: "custom",
  }));
}

export function buildCalcCrewTaskDeskOfferPayload(
  item: OrganizationCalcCrewTaskListItem,
  meta = "",
): OfferPayload {
  const rows = taskServiceRows(item);
  const total = item.total;
  return {
    obj: {
      client: item.client.trim() || item.place.trim(),
      phone: "",
      address: item.place.trim(),
    },
    model: { name: item.title, maker: "" },
    disc: 0,
    per: [],
    rows: [],
    doc: "crew_task",
    crewTaskExecutor: item.executor.trim(),
    crewTaskMeta: meta,
    crewTaskTitle: item.title,
    services: {
      rows,
      sum: total,
      total,
      none: 0,
      adjMode: "discount",
      adjPct: 0,
      adjShowSeparate: false,
      adjAmount: 0,
    },
    grandTotal: total,
    grandNone: 0,
  };
}

export function calcCrewTaskDeskOfferHref(
  item: OrganizationCalcCrewTaskListItem,
  meta = "",
): string {
  return `/doors-calculator/offer#${encodeOfferPayload(buildCalcCrewTaskDeskOfferPayload(item, meta))}`;
}