/** @vitest-environment node */
import { describe, expect, it } from "vitest";
import { fetchPublicWorkerRepairProject } from "@/lib/repair-projects/worker-public-api";

describe("fetchPublicWorkerRepairProject integration", () => {
  it("rejects when upstream is unreachable", async () => {
    const previous = process.env.REMCARD_API_BASE_URL;
    process.env.REMCARD_API_BASE_URL = "http://127.0.0.1:9";
    try {
      await expect(fetchPublicWorkerRepairProject("integration-token")).rejects.toBeTruthy();
    } finally {
      if (previous === undefined) delete process.env.REMCARD_API_BASE_URL;
      else process.env.REMCARD_API_BASE_URL = previous;
    }
  });
});