import { getAppUrl } from "@/lib/config";

export function doorPurchasePublicUrl(token: string): string {
  const t = token.trim();
  return `${getAppUrl()}/zakupka/${encodeURIComponent(t)}`;
}