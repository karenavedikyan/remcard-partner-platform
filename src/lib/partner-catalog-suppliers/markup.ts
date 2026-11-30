import { roundClientPrice } from "./pricing";

export type MarkupValidation =
  | { ok: true; value: number }
  | { ok: false; message: string };

export function validateMarkup(raw: string | number | null | undefined): MarkupValidation {
  const digits = String(raw ?? "")
    .replace(/[^\d]/g, "")
    .trim();
  if (!digits) {
    return { ok: false, message: "Укажите наценку от 0 до 300 %." };
  }
  const value = Number.parseInt(digits, 10);
  if (!Number.isFinite(value) || value < 0 || value > 300) {
    return { ok: false, message: "Укажите наценку от 0 до 300 %." };
  }
  return { ok: true, value };
}

export function clientPriceFromMode(
  dealer: number,
  rrc: number,
  mode: "rrc" | "pct",
  pct: number,
): number {
  if (mode === "rrc") return rrc;
  return roundClientPrice(dealer * (1 + pct / 100));
}