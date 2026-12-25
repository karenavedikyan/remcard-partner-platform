import { remcardFetch } from "@/lib/api-client";

export const PARTNER_DOOR_RATES_PATH = "/api/pro/organization/door-rates";

export type DoorRateWireItem = {
  code: string;
  name: string;
  unit: string;
  price: number | null;
};

export type DoorRatesResponse = {
  canEdit: boolean;
  items: DoorRateWireItem[];
};

export type DoorRateItem = {
  code: string;
  name: string;
  unit: string;
  price: number | null;
};

export function parseDoorRatesResponse(
  payload: DoorRatesResponse | null | undefined,
): { canEdit: boolean; items: DoorRateItem[] } {
  const items = Array.isArray(payload?.items) ? payload.items : [];
  return {
    canEdit: Boolean(payload?.canEdit),
    items: items
      .filter((row) => row && typeof row.code === "string" && row.code.length > 0)
      .map((row) => ({
        code: row.code,
        name: typeof row.name === "string" ? row.name : row.code,
        unit: typeof row.unit === "string" ? row.unit : "шт",
        price:
          row.price === null || row.price === undefined
            ? null
            : typeof row.price === "number" && Number.isFinite(row.price)
              ? row.price
              : null,
      })),
  };
}

export function doorRatesByCode(items: DoorRateItem[]): Map<string, DoorRateItem> {
  return new Map(items.map((i) => [i.code, i]));
}

export async function fetchPartnerDoorRates(): Promise<{
  canEdit: boolean;
  items: DoorRateItem[];
}> {
  const payload = await remcardFetch<DoorRatesResponse>(PARTNER_DOOR_RATES_PATH);
  return parseDoorRatesResponse(payload);
}

export async function savePartnerDoorRates(
  items: Array<{ code: string; price: number | null }>,
): Promise<{ canEdit: boolean; items: DoorRateItem[] }> {
  const payload = await remcardFetch<DoorRatesResponse>(PARTNER_DOOR_RATES_PATH, {
    method: "PUT",
    // Контракт бэкенда: { prices: { код: цена | null } }.
    body: { prices: Object.fromEntries(items.map((i) => [i.code, i.price])) },
  });
  return parseDoorRatesResponse(payload);
}