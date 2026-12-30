import { calcCrewTaskExecutorDisplayName } from "@/lib/organization-calc-crew-tasks/desk-logic";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import { organizationCalcCrewTaskStatusLabel } from "@/lib/organization-calc-crew-tasks/status";
import type { DoorDeskTab } from "@/lib/organization-door-desk-lifecycle/types";
import { doorPurchaseDeskBuyWhoLabel, doorPurchaseLinesCountLabel } from "@/lib/organization-door-purchases/desk-logic";
import { doorPurchasesDeskSellerDisplayName } from "@/lib/organization-door-purchases/desk-logic";
import { organizationDoorPurchaseStatusLabel } from "@/lib/organization-door-purchases/status";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import { downloadSimpleXlsx } from "@/lib/spreadsheet/write-simple-xlsx";
import { doorQuoteDeskStatusLabel } from "@/lib/organization-door-quotes/desk-status";
import { doorOrderListContact, doorOrderRowTotalLabel } from "@/lib/organization-door-quotes/order-logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import { formatRub } from "@/lib/repair-projects/format";

const DEAL_HEADERS = [
  "№",
  "Клиент",
  "Расчёт",
  "Детали",
  "Дата",
  "Сумма",
  "Состояние",
] as const;

const BUY_HEADERS = [
  "Продавец",
  "Заявка",
  "Позиций",
  "Для заказа",
  "Дата",
  "Сумма",
  "Состояние",
] as const;

const TASK_HEADERS = [
  "Исполнитель",
  "Задание",
  "Детали",
  "Дата",
  "Сумма",
  "Состояние",
] as const;

function dealSumLabel(item: OrganizationDoorQuoteListItem): string {
  const noCalc = doorOrderRowTotalLabel(item);
  if (noCalc) return noCalc;
  return formatRub(item.total);
}

function dealClientLabel(item: OrganizationDoorQuoteListItem): string {
  const contact = doorOrderListContact(item);
  return contact || "Клиент не указан";
}

export function doorDeskDealListExcelRows(
  items: OrganizationDoorQuoteListItem[],
  dateLabelFor: (item: OrganizationDoorQuoteListItem) => string,
): string[][] {
  const rows: string[][] = [[...DEAL_HEADERS]];
  for (const item of items) {
    rows.push([
      item.orderNo != null ? String(item.orderNo) : "",
      dealClientLabel(item),
      item.title,
      item.noCalc ? [item.meta, "без расчёта"].filter(Boolean).join(" · ") : item.meta,
      dateLabelFor(item),
      dealSumLabel(item),
      doorQuoteDeskStatusLabel(item.status),
    ]);
  }
  return rows;
}

export function doorDeskPurchaseListExcelRows(
  items: OrganizationDoorPurchaseListItem[],
  quotesById: ReadonlyMap<string, OrganizationDoorQuoteListItem>,
  dateLabelFor: (item: OrganizationDoorPurchaseListItem) => string,
): string[][] {
  const rows: string[][] = [[...BUY_HEADERS]];
  for (const item of items) {
    const sum = item.total == null ? "—" : formatRub(item.total);
    rows.push([
      doorPurchasesDeskSellerDisplayName(item.seller),
      item.title,
      doorPurchaseLinesCountLabel(item.lines.length),
      doorPurchaseDeskBuyWhoLabel(item, quotesById),
      dateLabelFor(item),
      sum,
      organizationDoorPurchaseStatusLabel(item.status),
    ]);
  }
  return rows;
}

const TAB_FILE_STEM: Record<Exclude<DoorDeskTab, "tasks"> | "tasks", string> = {
  quotes: "proschiety",
  orders: "zakazy",
  buys: "zakupki",
  tasks: "zadaniya",
};

export function doorDeskListExcelFilename(
  tab: Exclude<DoorDeskTab, "tasks"> | "tasks",
): string {
  const day = new Date().toISOString().slice(0, 10);
  return `RemCard-${TAB_FILE_STEM[tab]}-${day}.xlsx`;
}

export function downloadDoorDeskDealListExcel(
  tab: "quotes" | "orders",
  items: OrganizationDoorQuoteListItem[],
  dateLabelFor: (item: OrganizationDoorQuoteListItem) => string,
): void {
  downloadSimpleXlsx(doorDeskDealListExcelRows(items, dateLabelFor), doorDeskListExcelFilename(tab));
}

export function downloadDoorDeskPurchaseListExcel(
  items: OrganizationDoorPurchaseListItem[],
  quotesById: ReadonlyMap<string, OrganizationDoorQuoteListItem>,
  dateLabelFor: (item: OrganizationDoorPurchaseListItem) => string,
): void {
  downloadSimpleXlsx(
    doorDeskPurchaseListExcelRows(items, quotesById, dateLabelFor),
    doorDeskListExcelFilename("buys"),
  );
}

export function doorDeskTaskListExcelRows(
  items: OrganizationCalcCrewTaskListItem[],
  dateLabelFor: (item: OrganizationCalcCrewTaskListItem) => string,
): string[][] {
  const rows: string[][] = [[...TASK_HEADERS]];
  for (const item of items) {
    const details = [item.context, `работ: ${item.works.length}`].filter(Boolean).join(" · ");
    rows.push([
      calcCrewTaskExecutorDisplayName(item.executor),
      item.title,
      details,
      dateLabelFor(item),
      formatRub(item.total),
      organizationCalcCrewTaskStatusLabel(item.status),
    ]);
  }
  return rows;
}

export function downloadDoorDeskTaskListExcel(
  items: OrganizationCalcCrewTaskListItem[],
  dateLabelFor: (item: OrganizationCalcCrewTaskListItem) => string,
): void {
  downloadSimpleXlsx(doorDeskTaskListExcelRows(items, dateLabelFor), doorDeskListExcelFilename("tasks"));
}