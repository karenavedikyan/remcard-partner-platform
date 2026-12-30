import { getAppUrl } from "@/lib/config";

export function calcCrewTaskPublicUrl(token: string): string {
  const t = token.trim();
  return `${getAppUrl()}/doors-task/${encodeURIComponent(t)}`;
}