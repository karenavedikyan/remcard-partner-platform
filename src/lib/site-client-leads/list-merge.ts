import type { OrganizationMaterialRequestListItem } from "@/lib/organization-material-requests/types";
import type { SiteClientLeadAssignmentRow } from "@/lib/site-client-leads/types";

export type ClientsRequestListRow =
  | { kind: "site-lead"; sortAt: string; assignment: SiteClientLeadAssignmentRow }
  | { kind: "material"; sortAt: string; item: OrganizationMaterialRequestListItem };

export function mergeClientsRequestRows(params: {
  siteLeads: SiteClientLeadAssignmentRow[];
  materialRequests: OrganizationMaterialRequestListItem[];
  includeMaterialRequests: boolean;
}): ClientsRequestListRow[] {
  const { siteLeads, materialRequests, includeMaterialRequests } = params;
  const rows: ClientsRequestListRow[] = siteLeads.map((assignment) => ({
    kind: "site-lead",
    sortAt: assignment.lead.createdAt || assignment.createdAt,
    assignment,
  }));
  if (includeMaterialRequests) {
    for (const item of materialRequests) {
      rows.push({ kind: "material", sortAt: item.sentAt, item });
    }
  }
  rows.sort((a, b) => (a.sortAt < b.sortAt ? 1 : a.sortAt > b.sortAt ? -1 : 0));
  return rows;
}