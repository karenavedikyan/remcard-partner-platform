import type { ProContextSnapshot } from "@/lib/profile-cabinet-access";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

/** Значение отбора «Сотрудник»: все, владелец или userId сотрудника. */
export type DoorDeskStaffFilterValue = "*" | "me" | string;

export function doorDeskResponsibleOwnerFilterLabel(proContext: ProContextSnapshot | null | undefined): string {
  const role = proContext?.role;
  if (role === "ORG_OWNER" || role === "SOLO_PARTNER") return "Вы";
  return "Владелец";
}

export function doorDeskListItemStaffFilterKey(item: OrganizationDoorQuoteListItem): DoorDeskStaffFilterValue {
  return item.responsible?.userId ?? "me";
}

export function doorDeskListMatchesStaffFilter(
  item: OrganizationDoorQuoteListItem,
  filter: DoorDeskStaffFilterValue,
): boolean {
  if (filter === "*") return true;
  return doorDeskListItemStaffFilterKey(item) === filter;
}

export function doorDeskStaffFilterOptionsFromItems(
  items: OrganizationDoorQuoteListItem[],
  ownerLabel: string,
): Array<{ value: DoorDeskStaffFilterValue; label: string }> {
  const options: Array<{ value: DoorDeskStaffFilterValue; label: string }> = [
    { value: "*", label: "Все сотрудники" },
    { value: "me", label: ownerLabel },
  ];
  const seen = new Set<string>();
  for (const item of items) {
    const r = item.responsible;
    if (!r?.userId || seen.has(r.userId)) continue;
    seen.add(r.userId);
    options.push({ value: r.userId, label: r.name });
  }
  return options;
}

export function doorDeskRowResponsibleSubtitle(item: OrganizationDoorQuoteListItem): string {
  return item.responsible?.name?.trim() ?? "";
}