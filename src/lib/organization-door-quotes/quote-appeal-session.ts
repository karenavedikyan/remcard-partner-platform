export const DOOR_QUOTE_BOUND_APPEAL_ID_KEY = "remcard.door-wizard.quote-appeal-id.v1";

export function readDoorQuoteBoundAppealId(): string | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const id = sessionStorage.getItem(DOOR_QUOTE_BOUND_APPEAL_ID_KEY)?.trim();
    return id || null;
  } catch {
    return null;
  }
}

export function writeDoorQuoteBoundAppealId(id: string | null): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    if (!id) sessionStorage.removeItem(DOOR_QUOTE_BOUND_APPEAL_ID_KEY);
    else sessionStorage.setItem(DOOR_QUOTE_BOUND_APPEAL_ID_KEY, id);
  } catch {
    /* ignore */
  }
}