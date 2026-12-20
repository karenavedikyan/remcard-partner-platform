import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  postRepairProjectTeamMemberRemind,
  postRepairProjectWorkerLink,
  postRepairProjectWorkerLinkRevoke,
} from "@/lib/repair-projects/api";
import {
  fetchPublicWorkerRepairProject,
  patchPublicWorkerRepairProjectTask,
  postProRepairProjectWorkerLinkClaim,
  postPublicWorkerRepairProjectComment,
  postPublicWorkerRepairProjectReady,
} from "@/lib/repair-projects/worker-public-api";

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

describe("repair-projects worker API paths", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
    remcardFetch.mockResolvedValue(JSON.parse(readFileSync(snapshotPath, "utf8")));
  });

  it("public worker routes", async () => {
    await fetchPublicWorkerRepairProject("tok");
    expect(remcardFetch).toHaveBeenCalledWith("/api/public/repair-projects/worker/tok", {
      signal: undefined,
    });

    await patchPublicWorkerRepairProjectTask("tok", "t1", { done: true });
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/public/repair-projects/worker/tok/tasks/t1",
      { method: "PATCH", body: { done: true } },
    );

    await postPublicWorkerRepairProjectComment("tok", { text: "Нужен автомат" });
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/public/repair-projects/worker/tok/comment",
      { method: "POST", body: { text: "Нужен автомат" } },
    );

    await postPublicWorkerRepairProjectReady("tok", { comment: "Готово" });
    expect(remcardFetch).toHaveBeenCalledWith("/api/public/repair-projects/worker/tok/ready", {
      method: "POST",
      body: { comment: "Готово" },
    });

  });

  it("posts worker-link claim with token body", async () => {
    remcardFetch.mockResolvedValue({ ok: true, projectId: "pr-1" });
    await postProRepairProjectWorkerLinkClaim("tok");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/worker-link/claim", {
      method: "POST",
      body: { token: "tok" },
    });
  });

  it("lead worker-link and remind", async () => {
    remcardFetch.mockResolvedValue({
      publicToken: "tok",
      publicUrl: "/api/public/repair-projects/worker/tok",
      tokenRevokedAt: null,
      workerLinkSentAt: "2026-12-09T12:00:00.000Z",
    });
    await postRepairProjectWorkerLink("pr-1", "mem-1");
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/team/mem-1/worker-link",
      { method: "POST", body: {} },
    );

    await postRepairProjectWorkerLinkRevoke("pr-1", "mem-1");
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/team/mem-1/worker-link/revoke",
      { method: "POST", body: {} },
    );

    await postRepairProjectTeamMemberRemind("pr-1", "mem-1");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/pr-1/team/mem-1/remind", {
      method: "POST",
      body: {},
    });
  });
});