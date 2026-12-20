/** @vitest-environment node */
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchPublicWorkerRepairProject } from "@/lib/repair-projects/worker-public-api";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  RemcardApiError: class extends Error {
    status: number;
    body: unknown;
    constructor(status: number, message: string, body: unknown = null) {
      super(message);
      this.status = status;
      this.body = body;
    }
  },
}));

const snapshotPath = path.join(
  import.meta.dirname,
  "fixtures/worker-sheet.snapshot.json",
);

describe("fetchPublicWorkerRepairProject integration", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
  });

  it("parses and validates real-shaped GET body from fixture", async () => {
    const fixture = JSON.parse(readFileSync(snapshotPath, "utf8"));
    remcardFetch.mockResolvedValue(fixture);
    const res = await fetchPublicWorkerRepairProject("demo-token");
    expect(res.sheet.progress.open).toBe(3);
    expect(res.sheet.photos).toEqual({ count: 1 });
  });

  it("fails when required progress fields are missing", async () => {
    const fixture = JSON.parse(readFileSync(snapshotPath, "utf8")) as {
      sheet: { project: Record<string, unknown> };
    };
    const { progress: _, ...project } = fixture.sheet.project;
    remcardFetch.mockResolvedValue({
      viewer: null,
      sheet: { ...fixture.sheet, project },
    });
    await expect(fetchPublicWorkerRepairProject("demo-token")).rejects.toThrow();
  });

  it("allows extra keys on sheet from upstream", async () => {
    const fixture = JSON.parse(readFileSync(snapshotPath, "utf8")) as {
      sheet: Record<string, unknown>;
    };
    remcardFetch.mockResolvedValue({
      viewer: null,
      sheet: { ...fixture.sheet, phase: "work" },
    });
    await expect(fetchPublicWorkerRepairProject("demo-token")).resolves.toBeTruthy();
  });

  it("rejects when upstream is unreachable", async () => {
    const previous = process.env.REMCARD_API_BASE_URL;
    process.env.REMCARD_API_BASE_URL = "http://127.0.0.1:9";
    remcardFetch.mockRejectedValue(new Error("ECONNREFUSED"));
    try {
      await expect(fetchPublicWorkerRepairProject("integration-token")).rejects.toBeTruthy();
    } finally {
      if (previous === undefined) delete process.env.REMCARD_API_BASE_URL;
      else process.env.REMCARD_API_BASE_URL = previous;
    }
  });
});