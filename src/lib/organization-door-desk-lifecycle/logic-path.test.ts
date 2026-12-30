// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  doorDeskFilterByBucket,
  doorDeskLifeBucket,
} from "@/lib/organization-door-desk-lifecycle/logic";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";

function quote(id: string, life: Partial<OrganizationDoorQuoteListItem>): OrganizationDoorQuoteListItem {
  return {
    id,
    client: "Клиент",
    phone: "",
    title: "Двери",
    meta: "",
    total: 1000,
    noCalc: false,
    status: "quote",
    orderNo: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    archivedAt: null,
    deletedAt: null,
    purgeAt: null,
    daysLeft: null,
    ...life,
  };
}

describe("door desk lifecycle path", () => {
  it("list → archive → trash → restore", () => {
    let item = quote("q1", {});

    expect(doorDeskLifeBucket(item)).toBe("active");
    let active = doorDeskFilterByBucket([item], "active");
    expect(active.map((x) => x.id)).toEqual(["q1"]);

    item = quote("q1", { archivedAt: "2026-12-10T00:00:00.000Z" });
    expect(doorDeskLifeBucket(item)).toBe("arch");
    active = doorDeskFilterByBucket([item], "active");
    expect(active).toHaveLength(0);
    expect(doorDeskFilterByBucket([item], "arch")).toHaveLength(1);

    item = quote("q1", {
      archivedAt: null,
      deletedAt: "2026-12-20T00:00:00.000Z",
      daysLeft: 25,
    });
    expect(doorDeskLifeBucket(item)).toBe("trash");
    expect(doorDeskFilterByBucket([item], "trash")[0]?.daysLeft).toBe(25);

    item = quote("q1", { archivedAt: null, deletedAt: null, daysLeft: null });
    expect(doorDeskLifeBucket(item)).toBe("active");
    expect(doorDeskFilterByBucket([item], "active")).toHaveLength(1);
  });
});