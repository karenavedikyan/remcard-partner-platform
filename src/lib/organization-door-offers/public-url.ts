import { getAppUrl } from "@/lib/config";

export function doorOfferPublicUrl(token: string): string {
  const t = token.trim();
  return `${getAppUrl()}/offer/${encodeURIComponent(t)}`;
}