import type {
  OrganizationDoorQuoteListItem,
  OrganizationDoorQuotePerson,
} from "@/lib/organization-door-quotes/types";

export const DOOR_QUOTE_FIXTURE_AUTHOR: OrganizationDoorQuotePerson = {
  userId: "user-owner",
  name: "Владелец",
};

/** author/responsible в JSON-ответах моков fetch (как на section/kalkulyator-be). */
export const doorQuoteWirePersonFields = {
  author: DOOR_QUOTE_FIXTURE_AUTHOR,
  responsible: null,
  docs: { kp: false, buy: false, task: false },
} as const;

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
    author: DOOR_QUOTE_FIXTURE_AUTHOR,
    responsible: null,
    docs: { kp: false, buy: false, task: false },
    ...partial,
  };
}