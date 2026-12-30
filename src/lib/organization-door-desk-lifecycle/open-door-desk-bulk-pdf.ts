import {
  DOOR_DESK_BULK_PDF_PATH,
  writeDoorDeskBulkPdfSession,
  type DoorDeskBulkPdfSession,
} from "@/lib/organization-door-desk-lifecycle/bulk-pdf-session";
import {
  assignDocumentTabUrl,
  closeDocumentTab,
  openBlankDocumentTab,
} from "@/lib/open-deferred-document-tab";

export const DOOR_DESK_BULK_PDF_NOTHING_MESSAGE =
  "Ни один документ не удалось собрать. Исправьте причины и повторите.";

export type OpenDoorDeskBulkPdfResult =
  | { ok: true; docCount: number; problemCount: number }
  | { ok: false; message: string };

export function openDoorDeskBulkPdfPrint(session: DoorDeskBulkPdfSession): OpenDoorDeskBulkPdfResult {
  if (!session.docs.length) {
    return { ok: false, message: DOOR_DESK_BULK_PDF_NOTHING_MESSAGE };
  }
  if (typeof window === "undefined") {
    return { ok: false, message: "Печать доступна только в браузере." };
  }

  const tab = openBlankDocumentTab();
  if (!tab) {
    return { ok: false, message: "Не удалось открыть вкладку. Разрешите всплывающие окна." };
  }

  try {
    writeDoorDeskBulkPdfSession(session);
    assignDocumentTabUrl(tab, `${window.location.origin}${DOOR_DESK_BULK_PDF_PATH}`);
    return {
      ok: true,
      docCount: session.docs.length,
      problemCount: session.problems.length,
    };
  } catch {
    closeDocumentTab(tab);
    return { ok: false, message: "Не удалось подготовить документы для печати." };
  }
}