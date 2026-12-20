import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertPublicWorkerGetResponse,
  assertWorkerLinkResponse,
} from "@/lib/repair-projects/worker-contract";

const snapshotPath = path.join(
  import.meta.dirname,
  "fixtures/worker-sheet.snapshot.json",
);

describe("worker-contract", () => {
  it("accepts backend e2e-shaped GET fixture", () => {
    const fixture = JSON.parse(readFileSync(snapshotPath, "utf8"));
    expect(() => assertPublicWorkerGetResponse(fixture)).not.toThrow();
  });

  it("accepts wait-state sheet with null project", () => {
    const waitPath = path.join(import.meta.dirname, "fixtures/worker-sheet-wait.snapshot.json");
    const fixture = JSON.parse(readFileSync(waitPath, "utf8"));
    expect(() => assertPublicWorkerGetResponse(fixture)).not.toThrow();
  });

  it("accepts opened block fixture with project address", () => {
    const openedPath = path.join(
      import.meta.dirname,
      "fixtures/worker-sheet-opened.snapshot.json",
    );
    const fixture = JSON.parse(readFileSync(openedPath, "utf8"));
    expect(() => assertPublicWorkerGetResponse(fixture)).not.toThrow();
  });

  it("rejects work sheet project without address key", () => {
    const fixture = JSON.parse(readFileSync(snapshotPath, "utf8")) as {
      sheet: { project: Record<string, unknown> };
    };
    const { address: _, ...project } = fixture.sheet.project;
    expect(() =>
      assertPublicWorkerGetResponse({
        ...fixture,
        sheet: { ...fixture.sheet, project },
      }),
    ).toThrow(/address/);
  });

  it("rejects GET without viewer", () => {
    const fixture = JSON.parse(readFileSync(snapshotPath, "utf8"));
    expect(() => assertPublicWorkerGetResponse({ sheet: fixture.sheet })).toThrow(/viewer/);
  });

  it("rejects incomplete sheet and legacy photos array", () => {
    expect(() => assertPublicWorkerGetResponse({ sheet: { phase: "work" }, viewer: null })).toThrow();
    const fixture = JSON.parse(readFileSync(snapshotPath, "utf8")) as {
      sheet: Record<string, unknown>;
    };
    expect(() =>
      assertPublicWorkerGetResponse({ viewer: null, sheet: { ...fixture.sheet, photos: [] } }),
    ).toThrow();
    expect(() =>
      assertPublicWorkerGetResponse({
        viewer: null,
        sheet: { ...(fixture.sheet as Record<string, unknown>), futureFlag: true },
      }),
    ).not.toThrow();
  });

  it("accepts flat worker-link POST body", () => {
    expect(() =>
      assertWorkerLinkResponse({
        publicToken: "tok",
        publicUrl: "/api/public/repair-projects/worker/tok",
        tokenRevokedAt: null,
        workerLinkSentAt: "2026-12-09T12:00:00.000Z",
      }),
    ).not.toThrow();
  });

  it("rejects legacy { memberId, workerLink } wrapper", () => {
    expect(() =>
      assertWorkerLinkResponse({
        memberId: "m1",
        workerLink: { publicToken: "tok" },
      }),
    ).toThrow();
  });
});