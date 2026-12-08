import type { RepairCalcLine, RepairCalcLineKind, RepairCalcManualLine } from "@/lib/repair-projects/calc-types";

/** Σ строки при вводе (qty × price, округление как на сервере). */
export function calcLineRowSum(qty: number, price: number): number {
  return Math.round(qty * price);
}

/** Итог группы / сметы при вводе до ответа сервера (только из уже пришедших qty/price). */
export function calcSum(
  lines: Array<Pick<RepairCalcLine | RepairCalcManualLine, "k" | "qty" | "price">>,
  kind?: RepairCalcLineKind,
): number {
  return lines
    .filter((l) => !kind || l.k === kind)
    .reduce((a, l) => a + Math.round(l.qty * l.price), 0);
}