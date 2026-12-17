// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  assertRepairProjectBulkResponse,
  assertRepairProjectEventsResponse,
  assertRepairProjectLifecycleFields,
  assertRepairProjectRightsPatchResponse,
} from "@/lib/repair-projects/lifecycle-contract";

describe("lifecycle contract", () => {
  it("asserts lifecycle fields on project row", () => {
    expect(() =>
      assertRepairProjectLifecycleFields(
        {
          archivedAt: null,
          deletedAt: "2026-12-01T00:00:00Z",
          purgeAt: "2026-12-08T00:00:00Z",
          downloadForWorkers: false,
        },
        "card",
      ),
    ).not.toThrow();
  });

  it("asserts bulk response", () => {
    const body = { done: ["a"], skipped: [{ id: "b", reason: "not_lead" }] };
    assertRepairProjectBulkResponse(body);
    expect(body.done).toEqual(["a"]);
  });

  it("asserts rights patch response", () => {
    const body = {
      ok: true,
      downloadForWorkers: true,
      leadSeesTeamWork: true,
      leadEditsTeamWork: false,
    };
    assertRepairProjectRightsPatchResponse(body);
    expect(body.leadEditsTeamWork).toBe(false);
    expect(() => assertRepairProjectRightsPatchResponse({ ok: true })).toThrow();
  });

  it("asserts events list", () => {
    const body = [
      {
        id: "e1",
        at: "2026-12-10T12:00:00Z",
        actorName: "Игорь",
        kind: "archived",
        meta: null,
      },
    ];
    assertRepairProjectEventsResponse(body);
    expect(body).toHaveLength(1);
  });
});