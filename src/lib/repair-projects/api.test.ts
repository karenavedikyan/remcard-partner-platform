import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteRepairProjectTask,
  patchRepairProjectTask,
  postRepairProjectTask,
  postRepairProjectTasksBulk,
  projectTasksBasePath,
} from "@/lib/repair-projects/api";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
}));

describe("repair-projects api task routes", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
    remcardFetch.mockResolvedValue({ viewer: {}, r: { id: "pr-1", stages: [] } });
  });

  it("uses project-level task URLs", () => {
    expect(projectTasksBasePath("pr-abc")).toBe("/api/pro/repair-projects/pr-abc/tasks");
  });

  it("POST task includes stageId in body", async () => {
    await postRepairProjectTask("pr-abc", {
      title: "Новая",
      stageId: "stg-1",
      stepId: "L2-7-1",
    });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/pr-abc/tasks", {
      method: "POST",
      body: { title: "Новая", stageId: "stg-1", stepId: "L2-7-1" },
    });
  });

  it("PATCH and DELETE task by project scope", async () => {
    await patchRepairProjectTask("pr-abc", "t-1", { done: true });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/pr-abc/tasks/t-1", {
      method: "PATCH",
      body: { done: true },
    });

    await deleteRepairProjectTask("pr-abc", "t-2");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/pr-abc/tasks/t-2", {
      method: "DELETE",
    });
  });

  it("POST bulk at project tasks bulk path", async () => {
    await postRepairProjectTasksBulk("pr-abc", {
      action: "skip",
      taskIds: ["t-1"],
    });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/pr-abc/tasks/bulk", {
      method: "POST",
      body: { action: "skip", taskIds: ["t-1"] },
    });
  });
});