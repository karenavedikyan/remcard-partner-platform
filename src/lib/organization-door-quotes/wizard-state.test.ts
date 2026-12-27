// @vitest-environment node
import { describe, expect, it } from "vitest";
import { doorQuotePersistId } from "@/lib/organization-door-quotes/wizard-state";

describe("doorQuotePersistId", () => {
  it("keeps id when client unchanged", () => {
    expect(doorQuotePersistId("dq-1", "Анна", "Анна")).toBe("dq-1");
    expect(doorQuotePersistId("dq-1", " Анна ", "Анна")).toBe("dq-1");
  });

  it("drops id when client changed — new record", () => {
    expect(doorQuotePersistId("dq-1", "Анна", "Борис")).toBeNull();
  });

  it("keeps draft id when client changes", () => {
    expect(doorQuotePersistId("dq-1", "", "Борис", "draft")).toBe("dq-1");
  });
});