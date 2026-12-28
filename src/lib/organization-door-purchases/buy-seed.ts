import type {
  OrganizationDoorPurchaseAnswer,
  OrganizationDoorPurchaseLine,
} from "@/lib/organization-door-purchases/types";

const KEY = (quoteId: string) => `door-purchase-buy-seed:${quoteId.trim()}`;

type SeedPayload = { byK: Record<string, string> };

export function buildDoorPurchaseBuySeedByK(
  lines: OrganizationDoorPurchaseLine[],
  answer: OrganizationDoorPurchaseAnswer | null,
): Record<string, string> {
  if (!answer) return {};
  const out: Record<string, string> = {};
  for (const line of lines) {
    const av = answer.availability[line.k];
    if (av === "no") continue;
    const price = answer.prices[line.k];
    if (typeof price === "number" && Number.isFinite(price)) {
      out[line.k] = String(price);
    }
  }
  return out;
}

export function writeDoorPurchaseBuySeed(quoteId: string, byK: Record<string, string>): void {
  const id = quoteId.trim();
  if (!id || typeof localStorage === "undefined") return;
  if (!Object.keys(byK).length) {
    localStorage.removeItem(KEY(id));
    return;
  }
  const payload: SeedPayload = { byK };
  localStorage.setItem(KEY(id), JSON.stringify(payload));
}

export function readDoorPurchaseBuySeed(quoteId: string): Record<string, string> | null {
  const id = quoteId.trim();
  if (!id || typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SeedPayload;
    if (!parsed?.byK || typeof parsed.byK !== "object") return null;
    return parsed.byK;
  } catch {
    return null;
  }
}

export function clearDoorPurchaseBuySeed(quoteId: string): void {
  const id = quoteId.trim();
  if (!id || typeof localStorage === "undefined") return;
  localStorage.removeItem(KEY(id));
}