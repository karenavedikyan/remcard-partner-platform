import type { SiteClientLeadAssignmentStatus } from "@/lib/site-client-leads/types";

export const SITE_CLIENT_LEAD_DEFAULT_CLIENT_NAME = "Клиент с сайта" as const;

export const SITE_CLIENT_LEAD_GUEST_REPLY_NOTICE =
  "Клиент оставил заявку без входа на сайт, ответить из кабинета нельзя" as const;

const STATUS_LABELS: Record<SiteClientLeadAssignmentStatus, string> = {
  NEW: "Новая",
  SENT: "Новая",
  ACCEPTED: "Принята",
  IN_PROGRESS: "В работе",
  SOLD: "Выполнена",
  REFUSED: "Отказ",
  THINKING: "Клиент думает",
};

const STATUS_TONES: Record<SiteClientLeadAssignmentStatus, string> = {
  NEW: "accent",
  SENT: "accent",
  ACCEPTED: "",
  IN_PROGRESS: "",
  SOLD: "good",
  REFUSED: "",
  THINKING: "",
};

export function siteClientLeadStatusLabel(status: SiteClientLeadAssignmentStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function siteClientLeadStatusTone(status: SiteClientLeadAssignmentStatus): string {
  return STATUS_TONES[status] ?? "";
}

export function siteClientLeadClientDisplayName(
  lead: { clientUser?: { displayName: string } | null },
): string {
  const name = lead.clientUser?.displayName?.trim();
  return name || SITE_CLIENT_LEAD_DEFAULT_CLIENT_NAME;
}

export function countFreshSiteClientLeads(
  assignments: { status: SiteClientLeadAssignmentStatus }[],
): number {
  return assignments.filter((a) => a.status === "SENT" || a.status === "NEW").length;
}

export function isFreshSiteClientLeadStatus(status: SiteClientLeadAssignmentStatus): boolean {
  return status === "SENT" || status === "NEW";
}