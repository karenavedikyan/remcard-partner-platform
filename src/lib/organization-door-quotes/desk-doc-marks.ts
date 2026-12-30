import type { OrganizationDoorQuoteListDocs } from "@/lib/organization-door-quotes/types";

const MARK_ORDER: ReadonlyArray<{ key: keyof OrganizationDoorQuoteListDocs; label: string }> = [
  { key: "kp", label: "КП" },
  { key: "buy", label: "Заявка" },
  { key: "task", label: "Задание" },
];

export function doorDeskDocMarkLabels(docs: OrganizationDoorQuoteListDocs): string[] {
  return MARK_ORDER.filter((m) => docs[m.key]).map((m) => m.label);
}