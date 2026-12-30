import { getAppUrl } from "@/lib/config";

export function doorColleaguePublicUrl(token: string): string {
  const t = token.trim();
  return `${getAppUrl()}/colleague/${encodeURIComponent(t)}`;
}