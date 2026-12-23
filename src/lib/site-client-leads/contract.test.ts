// @vitest-environment node
import { describe, expect, it } from "vitest";
import { assertSiteClientLeadsListResponse } from "@/lib/site-client-leads/contract";
import {
  siteClientLeadClientDisplayName,
  siteClientLeadStatusLabel,
} from "@/lib/site-client-leads/status";
import type { SiteClientLeadAssignmentStatus } from "@/lib/site-client-leads/types";

const ALL_STATUSES: SiteClientLeadAssignmentStatus[] = [
  "NEW",
  "SENT",
  "ACCEPTED",
  "IN_PROGRESS",
  "SOLD",
  "REFUSED",
  "THINKING",
];

describe("site-client-leads contract", () => {
  it("parses list with every LeadStatus and empty client displayName", () => {
    const list = assertSiteClientLeadsListResponse({
      total: ALL_STATUSES.length,
      assignments: ALL_STATUSES.map((status, i) => ({
        id: `as-${i}`,
        status,
        refuseReason: null,
        createdAt: "2026-12-10T10:00:00.000Z",
        lead: {
          id: `lead-${i}`,
          createdAt: "2026-12-10T09:55:00.000Z",
          category: "Категория",
          stage: null,
          comment: null,
          addressCity: null,
          contactVia: null,
          clientUserId: "u1",
          clientUser: { displayName: "" },
        },
      })),
    });
    expect(list.assignments).toHaveLength(ALL_STATUSES.length);
    expect(list.assignments.map((a) => a.status)).toEqual(ALL_STATUSES);
    expect(siteClientLeadClientDisplayName(list.assignments[0].lead)).toBe("Клиент с сайта");
    expect(siteClientLeadStatusLabel("NEW")).toBe("Новая");
    expect(siteClientLeadStatusLabel("THINKING")).toBe("Клиент думает");

    const missingName = assertSiteClientLeadsListResponse({
      total: 1,
      assignments: [
        {
          id: "as-guest",
          status: "SENT",
          refuseReason: null,
          createdAt: "2026-12-10T10:00:00.000Z",
          lead: {
            id: "lead-guest",
            createdAt: "2026-12-10T09:55:00.000Z",
            category: null,
            stage: null,
            comment: null,
            addressCity: null,
            contactVia: null,
            clientUserId: null,
            clientUser: null,
          },
        },
      ],
    });
    expect(siteClientLeadClientDisplayName(missingName.assignments[0].lead)).toBe("Клиент с сайта");
  });
});