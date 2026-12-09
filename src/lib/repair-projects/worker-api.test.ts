import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  postRepairProjectTeamMemberRemind,
  postRepairProjectWorkerLink,
  postRepairProjectWorkerLinkRevoke,
} from "@/lib/repair-projects/api";
import {
  fetchPublicWorkerRepairProject,
  patchPublicWorkerRepairProjectTask,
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

describe("repair-projects worker API paths", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
    remcardFetch.mockResolvedValue({ sheet: { phase: "work" } });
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

  it("lead worker-link and remind", async () => {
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