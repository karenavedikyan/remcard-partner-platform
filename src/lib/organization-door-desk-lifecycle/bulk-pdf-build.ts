import { fetchPartnerDoorModels } from "@/lib/doorCalculator/partner-door-models";
import { fetchPartnerDoorRates } from "@/lib/doorCalculator/partner-door-rates";
import { fetchOrganizationDoorQuote } from "@/lib/organization-door-quotes/api";
import {
  buildDoorQuoteDeskKpOfferPayload,
  DOOR_QUOTE_DESK_KP_BAD_STATE_MESSAGE,
  DOOR_QUOTE_DESK_KP_NO_CALC_MESSAGE,
} from "@/lib/organization-door-quotes/desk-kp-offer";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { buildCalcCrewTaskDeskOfferPayload } from "@/lib/organization-calc-crew-tasks/desk-offer";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import { buildDoorPurchaseDeskSellerOfferPayload } from "@/lib/organization-door-purchases/desk-offer";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import type { DoorDeskBulkPdfSession } from "@/lib/organization-door-desk-lifecycle/bulk-pdf-session";

function quoteDeskDocTitle(item: OrganizationDoorQuoteListItem): string {
  const who = item.client?.trim() || item.phone?.trim();
  return [item.title, who, item.meta].filter(Boolean).join(" · ");
}

function purchaseDeskDocTitle(item: OrganizationDoorPurchaseListItem): string {
  return [item.title, item.seller?.trim()].filter(Boolean).join(" · ");
}

function taskDeskDocTitle(item: OrganizationCalcCrewTaskListItem): string {
  return item.title?.trim() || "Задание";
}

async function loadDoorCatalogAndRates(): Promise<{
  catalog: Awaited<ReturnType<typeof fetchPartnerDoorModels>>;
  rateItems: Awaited<ReturnType<typeof fetchPartnerDoorRates>>["items"];
}> {
  const [catalog, rates] = await Promise.all([
    fetchPartnerDoorModels(),
    fetchPartnerDoorRates(),
  ]);
  return { catalog, rateItems: rates.items };
}

export async function buildDoorDeskBulkPdfForQuotes(
  items: OrganizationDoorQuoteListItem[],
): Promise<DoorDeskBulkPdfSession> {
  const docs: DoorDeskBulkPdfSession["docs"] = [];
  const problems: DoorDeskBulkPdfSession["problems"] = [];
  if (!items.length) return { docs, problems };

  const { catalog, rateItems } = await loadDoorCatalogAndRates();

  for (const item of items) {
    const title = quoteDeskDocTitle(item);
    if (item.noCalc) {
      problems.push({ id: item.id, title, message: DOOR_QUOTE_DESK_KP_NO_CALC_MESSAGE });
      continue;
    }
    try {
      const detail = await fetchOrganizationDoorQuote(item.id);
      const payload = buildDoorQuoteDeskKpOfferPayload({
        state: detail.item.state,
        catalog,
        rateItems,
        client: {
          client: detail.item.client,
          phone: detail.item.phone,
          address: sessionObjAddress(detail.item.state),
        },
      });
      if (!payload) {
        problems.push({ id: item.id, title, message: DOOR_QUOTE_DESK_KP_BAD_STATE_MESSAGE });
        continue;
      }
      docs.push({ id: item.id, title, payload });
    } catch {
      problems.push({
        id: item.id,
        title,
        message: "Не удалось загрузить расчёт.",
      });
    }
  }

  return { docs, problems };
}

function sessionObjAddress(state: Record<string, unknown>): string {
  const obj = state.obj;
  if (!obj || typeof obj !== "object") return "";
  const address = (obj as { address?: unknown }).address;
  return typeof address === "string" ? address : "";
}

export function buildDoorDeskBulkPdfForPurchases(
  items: OrganizationDoorPurchaseListItem[],
): DoorDeskBulkPdfSession {
  const docs: DoorDeskBulkPdfSession["docs"] = [];
  const problems: DoorDeskBulkPdfSession["problems"] = [];

  for (const item of items) {
    const title = purchaseDeskDocTitle(item);
    if (!(item.lines?.length ?? 0)) {
      problems.push({
        id: item.id,
        title,
        message: "В заявке нет позиций — документ собрать нельзя.",
      });
      continue;
    }
    docs.push({
      id: item.id,
      title,
      payload: buildDoorPurchaseDeskSellerOfferPayload(item),
    });
  }

  return { docs, problems };
}

export function buildDoorDeskBulkPdfForCrewTasks(
  items: OrganizationCalcCrewTaskListItem[],
  quoteMetaByQuoteId: Map<string, string>,
): DoorDeskBulkPdfSession {
  const docs: DoorDeskBulkPdfSession["docs"] = [];
  const problems: DoorDeskBulkPdfSession["problems"] = [];

  for (const item of items) {
    const title = taskDeskDocTitle(item);
    if (!(item.works?.length ?? 0)) {
      problems.push({
        id: item.id,
        title,
        message: "В задании нет работ — документ собрать нельзя.",
      });
      continue;
    }
    const meta = item.quoteId ? quoteMetaByQuoteId.get(item.quoteId) ?? "" : "";
    docs.push({
      id: item.id,
      title,
      payload: buildCalcCrewTaskDeskOfferPayload(item, meta),
    });
  }

  return { docs, problems };
}