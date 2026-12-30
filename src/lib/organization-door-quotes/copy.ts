export const DOOR_QUOTE_TITLE = "Двери и проёмы";

export function doorQuoteOpeningsMeta(openingCount: number): string {
  const n = Math.max(0, Math.floor(openingCount));
  const mod10 = n % 10;
  const mod100 = n % 100;
  let word: string;
  if (mod10 === 1 && mod100 !== 11) word = "проём";
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) word = "проёма";
  else word = "проёмов";
  return `${n} ${word}`;
}

export function resolveDoorQuoteClient(input: {
  client: string;
  phone: string;
}): string {
  const fromName = input.client.trim();
  if (fromName) return fromName;
  return input.phone.trim();
}

export function formatDoorQuoteRub(total: number): string {
  return `${Math.round(total).toLocaleString("ru-RU")} ₽`;
}

export const DOOR_QUOTE_FLASH_STORAGE_KEY = "remcard.clients.door-quote-flash.v1";

export type DoorQuoteClientsFlash = {
  tab: "calc" | "quotes" | "orders" | "journal";
  message: string;
};

export function writeDoorQuoteClientsFlash(flash: DoorQuoteClientsFlash): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(DOOR_QUOTE_FLASH_STORAGE_KEY, JSON.stringify(flash));
  } catch {
    /* ignore */
  }
}

export function readDoorQuoteClientsFlash(): DoorQuoteClientsFlash | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(DOOR_QUOTE_FLASH_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const p = parsed as DoorQuoteClientsFlash;
    if (
      p.tab !== "calc" &&
      p.tab !== "quotes" &&
      p.tab !== "orders" &&
      p.tab !== "journal"
    )
      return null;
    if (typeof p.message !== "string" || !p.message.trim()) return null;
    return { tab: p.tab, message: p.message };
  } catch {
    return null;
  }
}

export function clearDoorQuoteClientsFlash(): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.removeItem(DOOR_QUOTE_FLASH_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function doorQuoteSavedFlashMessage(): string {
  return "Расчёт сохранён в «Просчёты»";
}

export function doorQuoteLockedFlashMessage(orderNo: number): string {
  return `Этот расчёт уже в заказе № ${orderNo}`;
}

export const DOOR_QUOTE_SAVE_ERROR_MESSAGE = "Не удалось сохранить расчёт. Повторите.";

export const DOOR_QUOTE_LOAD_ERROR_MESSAGE = "Не удалось открыть расчёт";

export const DOOR_QUOTES_LIST_LOAD_ERROR = "Не удалось загрузить список";

export function doorQuoteClientsMatch(a: string, b: string): boolean {
  return a.trim() === b.trim();
}