import type { PartnerRegistryItem } from "@/lib/prof-admin-partners-api";

export function partnerWalletOrganization(
  row: PartnerRegistryItem,
): { id: string; name: string } | null {
  const orgs = row.organizations;
  if (orgs && orgs.length > 0) {
    const first = orgs[0];
    if (first?.id) {
      return { id: first.id, name: first.name || row.organizationName || first.id };
    }
  }
  return null;
}

export function formatWalletRub(amount: number): string {
  return `${Math.round(amount).toLocaleString("ru-RU")} ₽`;
}