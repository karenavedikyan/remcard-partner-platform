import type { DoorPurchaseLine } from "@/lib/doorCalculator/door-purchase";
import type { OrganizationDoorPurchaseLine } from "@/lib/organization-door-purchases/types";

export function organizationDoorPurchaseLinesFromCalc(
  lines: DoorPurchaseLine[],
): OrganizationDoorPurchaseLine[] {
  return lines.map((line) => ({
    k: line.k,
    name: line.name,
    unit: "шт",
    qty: line.qty,
    est: line.effectiveUnit,
  }));
}