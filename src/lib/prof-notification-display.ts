import { partnerOwnDirectionInboxCopy } from "@/lib/own-direction-notices";
import type { ProfNotificationItem } from "@/lib/prof-notifications";

export function profNotificationDisplayText(
  item: Pick<ProfNotificationItem, "type" | "title" | "body" | "meta">,
): { title: string; body: string } {
  const own = partnerOwnDirectionInboxCopy(item);
  if (own) return own;
  return {
    title: item.title,
    body: item.body,
  };
}