import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRepairProject,
  deleteRepairProjectTask,
  patchRepairProjectTask,
  postRepairProjectTask,
  postRepairProjectTasksBulk,
  projectTasksBasePath,
} from "@/lib/repair-projects/api";
import { freshWizardState } from "@/lib/repair-projects/wizard-mapper";
import { buildCreatePayload } from "@/lib/repair-projects/wizard-mapper";
import type { RepairCalculatorRef, RepairNavigatorRef } from "@/lib/repair-projects/wizard-types";
import { repairProjectWorkerPublicUrl } from "@/lib/repair-projects/worker-public-ui";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  RemcardApiError: class RemcardApiError extends Error {},
}));

vi.mock("@/lib/config", () => ({
  appConfig: { appUrl: "https://cabinet.example" },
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

  it("createRepairProject maps handout link URLs from team workerLink", async () => {
    remcardFetch.mockResolvedValue({
      r: {
        id: "pr-new",
        name: "Новый",
        team: {
          members: [
            {
              id: "mem-ext",
              workerLink: {
                publicToken: "handout-tok",
                publicUrl: "/api/public/repair-projects/worker/handout-tok",
                tokenRevokedAt: null,
                workerLinkSentAt: null,
                readyAt: null,
                comment: null,
              },
            },
          ],
        },
      },
      handout: [
        {
          memberId: "mem-ext",
          name: "Сергей",
          kind: "link",
          parts: [],
          workerUrl: "/api/public/repair-projects/worker/handout-tok",
        },
      ],
    });
    const calc = { kinds: { foreman: { whole: true, works: ["w1"] } } } as unknown as RepairCalculatorRef;
    const nav = { objectType: "x", roomType: null, stages: [] } as RepairNavigatorRef;
    const state = freshWizardState();
    state.works = new Set(["w1"]);
    const body = buildCreatePayload(state, calc, nav, "");
    const created = await createRepairProject(body);
    expect(created.handout?.[0]?.workerUrl).toBe(repairProjectWorkerPublicUrl("handout-tok"));
    expect(created.handout?.[0]?.workerUrl).not.toContain("/api/public/");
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