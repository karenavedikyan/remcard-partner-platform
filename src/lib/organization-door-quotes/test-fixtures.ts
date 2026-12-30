import type {
  OrganizationDoorQuoteListItem,
  OrganizationDoorQuotePerson,
} from "@/lib/organization-door-quotes/types";

const DEFAULT_AUTHOR: OrganizationDoorQuotePerson = {
  userId: "user-owner",
  name: "Владелец",
};

/** Тестовый list-item с обязательными author и responsible. */
export function doorQuoteListItemFixture(
  partial: Partial<OrganizationDoorQuoteListItem> & Pick<OrganizationDoorQuoteListItem, "id">,
): OrganizationDoorQuoteListItem {
  return {
    client: "",
    phone: "",
    title: "Двери и проёмы",
    meta: "",
    total: 0,
    noCalc: false,
    status: "quote",
    orderNo: null,
    createdAt: "2026-12-30T12:00:00.000Z",
    updatedAt: "2026-12-30T12:00:00.000Z",
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    author: DEFAULT_AUTHOR,
    responsible: null,
    ...partial,
  };
}