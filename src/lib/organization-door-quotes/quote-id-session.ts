import {
  readDoorQuoteBoundAppealId,
  writeDoorQuoteBoundAppealId,
} from "@/lib/organization-door-quotes/quote-appeal-session";

export const DOOR_QUOTE_ACTIVE_ID_KEY = "remcard.door-wizard.quote-id.v1";

export const DOOR_QUOTE_BOUND_CLIENT_KEY = "remcard.door-wizard.quote-client.v1";

export { readDoorQuoteBoundAppealId, writeDoorQuoteBoundAppealId };

export function readDoorQuoteActiveId(): string | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const id = sessionStorage.getItem(DOOR_QUOTE_ACTIVE_ID_KEY)?.trim();
    return id || null;
  } catch {
    return null;
  }
}

export function writeDoorQuoteActiveId(id: string | null): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    if (!id) sessionStorage.removeItem(DOOR_QUOTE_ACTIVE_ID_KEY);
    else sessionStorage.setItem(DOOR_QUOTE_ACTIVE_ID_KEY, id);
  } catch {
    /* ignore */
  }
}

export function readDoorQuoteBoundClient(): string | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(DOOR_QUOTE_BOUND_CLIENT_KEY);
    return raw === null ? null : raw;
  } catch {
    return null;
  }
}

export function writeDoorQuoteBoundClient(client: string | null): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    if (client === null || client === "") sessionStorage.removeItem(DOOR_QUOTE_BOUND_CLIENT_KEY);
    else sessionStorage.setItem(DOOR_QUOTE_BOUND_CLIENT_KEY, client);
  } catch {
    /* ignore */
  }
}

export function clearDoorQuoteSessionKeys(): void {
  writeDoorQuoteActiveId(null);
  writeDoorQuoteBoundClient(null);
  writeDoorQuoteBoundAppealId(null);
}