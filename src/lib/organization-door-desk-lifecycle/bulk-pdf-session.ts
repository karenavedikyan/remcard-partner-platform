import type { OfferPayload } from "@/lib/doorCalculator/types";

export const DOOR_DESK_BULK_PDF_SESSION_KEY = "remcard.door-desk.bulk-pdf.v1";

export type DoorDeskBulkPdfDoc = {
  id: string;
  title: string;
  payload: OfferPayload;
};

export type DoorDeskBulkPdfProblem = {
  id: string;
  title: string;
  message: string;
};

export type DoorDeskBulkPdfSession = {
  docs: DoorDeskBulkPdfDoc[];
  problems: DoorDeskBulkPdfProblem[];
};

export function writeDoorDeskBulkPdfSession(data: DoorDeskBulkPdfSession): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(DOOR_DESK_BULK_PDF_SESSION_KEY, JSON.stringify(data));
  } catch {
    /* quota */
  }
}

export function readDoorDeskBulkPdfSession(): DoorDeskBulkPdfSession | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(DOOR_DESK_BULK_PDF_SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const rec = parsed as DoorDeskBulkPdfSession;
    if (!Array.isArray(rec.docs) || !Array.isArray(rec.problems)) return null;
    return rec;
  } catch {
    return null;
  }
}

export function clearDoorDeskBulkPdfSession(): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.removeItem(DOOR_DESK_BULK_PDF_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export const DOOR_DESK_BULK_PDF_PATH = "/doors-calculator/offer/bulk";