import type { OrganizationDoorPurchaseStatus } from "@/lib/organization-door-purchases/types";

/** Открытые заявки для счётчика вкладки «Закупки» (как B_OPEN в partner/calc-hub.js). */
export const ORGANIZATION_DOOR_PURCHASE_OPEN_STATUSES = new Set<OrganizationDoorPurchaseStatus>([
  "sent",
  "invoiced",
  "paid",
  "shipped",
]);