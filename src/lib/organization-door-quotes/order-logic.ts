import { formatPhoneForDisplay } from "@/lib/contact-phone-display";
import { resolveDoorQuoteClient } from "@/lib/organization-door-quotes/copy";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

export type DoorOrderFormFields = {
  client: string;
  phone: string;
  title: string;
  total: string;
};

export type DoorOrderFormErrors = {
  contact?: string;
  title?: string;
};

export const DOOR_ORDERS_EMPTY_COPY =
  "Заказ появляется из просчёта: когда клиент согласился, нажмите «В заказ» во вкладке «Просчёты». Заказ без просчёта создаёт кнопка «Новый заказ».";

export const DOOR_ORDER_CONTACT_ERROR = "Укажите клиента или телефон";
export const DOOR_ORDER_TITLE_ERROR = "Напишите, что делаем";
export const DOOR_ORDER_NO_CALC_CARD_HINT =
  "Расчёта в заказе пока нет. Из расчёта делают КП, заявку продавцу и задание монтажникам; сумма заказа станет суммой расчёта.";

export const DOOR_ORDER_FORM_CREATE_LATER_HINT =
  "Расчёт можно добавить позже — в карточке заказа.";

export function doorOrderAttachWhoLine(item: {
  client: string;
  phone: string;
}): string {
  const name = item.client.trim();
  if (name) return name;
  const phone = item.phone.trim();
  if (!phone) return "клиент не указан";
  return formatPhoneForDisplay(phone) || phone;
}

export function doorOrderCalcAddedFlash(orderNo: number): string {
  return `Расчёт добавлен в заказ № ${orderNo}. Сумма заказа — по расчёту`;
}

export function doorOrderClientNameSuggestions(
  items: OrganizationDoorQuoteListItem[],
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const name = item.client.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out.sort((a, b) => a.localeCompare(b, "ru"));
}

export function validateDoorOrderForm(fields: DoorOrderFormFields): DoorOrderFormErrors {
  const errors: DoorOrderFormErrors = {};
  if (!fields.client.trim() && !fields.phone.trim()) {
    errors.contact = DOOR_ORDER_CONTACT_ERROR;
  }
  if (!fields.title.trim()) {
    errors.title = DOOR_ORDER_TITLE_ERROR;
  }
  return errors;
}

export function parseDoorOrderTotalInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const n = Number(trimmed.replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n);
}

export function doorOrderListContact(item: OrganizationDoorQuoteListItem): string {
  const fromName = item.client.trim();
  if (fromName) return fromName;
  const phone = item.phone.trim();
  if (!phone) return "";
  return formatPhoneForDisplay(phone) || phone;
}

export function doorOrderRowWho(item: OrganizationDoorQuoteListItem): string {
  if (item.orderNo == null) {
    return item.client || "Клиент не указан";
  }
  if (item.noCalc) {
    const who = doorOrderListContact(item) || "Клиент не указан";
    return `№ ${item.orderNo} · ${who}`;
  }
  return `№ ${item.orderNo} · ${item.client || "Клиент не указан"}`;
}

export function doorOrderCardSumLabel(item: OrganizationDoorQuoteListItem): string {
  if (item.total > 0) {
    return `${Math.round(item.total).toLocaleString("ru-RU")} ₽`;
  }
  return "сумма не указана";
}

export function doorOrderCardClientLabel(item: OrganizationDoorQuoteListItem): string {
  const name = item.client.trim();
  return name || "не указан";
}

export function doorOrderCardPhoneLabel(item: OrganizationDoorQuoteListItem): string | null {
  const phone = item.phone.trim();
  if (!phone) return null;
  return formatPhoneForDisplay(phone) || phone;
}

export function doorOrderRowSubtitle(item: OrganizationDoorQuoteListItem, dateLabel: string): string {
  if (item.noCalc) {
    return [item.title, "без расчёта", dateLabel].filter(Boolean).join(" · ");
  }
  return [item.title, item.meta, dateLabel].filter(Boolean).join(" · ");
}

export function doorOrderRowTotalLabel(item: OrganizationDoorQuoteListItem): string {
  if (item.noCalc && item.total <= 0) {
    return "без суммы";
  }
  return "";
}

export function doorOrderCreatedFlash(orderNo: number): string {
  return `Заказ № ${orderNo} создан`;
}

export function doorOrderUpdatedFlash(orderNo: number): string {
  return `Заказ № ${orderNo} изменён`;
}

export function doorOrderFormFieldsFromItem(item: OrganizationDoorQuoteListItem): DoorOrderFormFields {
  const phone = item.phone.trim();
  return {
    client: item.client,
    phone: phone ? formatPhoneForDisplay(phone) || phone : "",
    title: item.title,
    total: item.total > 0 ? String(item.total) : "",
  };
}