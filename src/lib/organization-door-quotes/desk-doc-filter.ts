import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

/** Значение отбора «Документы»; префикс «!» — отсутствие документа. */
export type DoorDeskDocFilterValue = "" | "kp" | "!kp" | "buy" | "!buy" | "task" | "!task";

export const DOOR_DESK_DOC_FILTER_OPTIONS: ReadonlyArray<{
  value: DoorDeskDocFilterValue;
  label: string;
}> = [
  { value: "", label: "Все документы" },
  { value: "kp", label: "Есть КП" },
  { value: "!kp", label: "Нет КП" },
  { value: "buy", label: "Есть заявка продавцу" },
  { value: "!buy", label: "Нет заявки продавцу" },
  { value: "task", label: "Есть задание" },
  { value: "!task", label: "Нет задания" },
];

export function doorDeskListMatchesDocFilter(
  item: OrganizationDoorQuoteListItem,
  filter: DoorDeskDocFilterValue,
): boolean {
  if (!filter) return true;
  const negate = filter.startsWith("!");
  const key = (negate ? filter.slice(1) : filter) as keyof OrganizationDoorQuoteListItem["docs"];
  const has = item.docs[key];
  return negate ? !has : has;
}