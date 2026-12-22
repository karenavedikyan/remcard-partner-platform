// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  assertSiteClientLeadRepliesResponse,
  assertSiteClientLeadsListResponse,
} from "@/lib/site-client-leads/contract";

describe("site-client-leads contract", () => {
  it("parses list and replies payloads", () => {
    const list = assertSiteClientLeadsListResponse({
      total: 1,
      assignments: [
        {
          id: "as-1",
          status: "SENT",
          refuseReason: null,
          createdAt: "2026-12-10T10:00:00.000Z",
          lead: {
            id: "lead-1",
            createdAt: "2026-12-10T09:55:00.000Z",
            category: "Ремонт",
            stage: "Черновая",
            comment: "Нужен замер",
            addressCity: "Краснодар",
            contactVia: "telegram",
            clientUserId: "u1",
            clientUser: { displayName: "Марина" },
          },
        },
      ],
    });
    expect(list.assignments[0].lead.clientUser?.displayName).toBe("Марина");

    const replies = assertSiteClientLeadRepliesResponse({
      replies: [
        {
          id: "r1",
          createdAt: "2026-12-10T11:00:00.000Z",
          text: "Здравствуйте",
          isMine: true,
        },
      ],
    });
    expect(replies.replies).toHaveLength(1);
  });
});