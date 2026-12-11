// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import { RemcardApiError } from "@/lib/api-client";
import {
  ASSIGN_LINK_MASTER_DUPLICATE_MESSAGE,
  isAssignLinkMasterDuplicateError,
  runRepairProjectAssignFlow,
  workerLinkExplicitlyRevoked,
  workerLinkHasActiveToken,
  WORKER_LINK_AFTER_ASSIGN_BANNER,
} from "@/lib/repair-projects/worker-link-flow";

const postRepairProjectAssign = vi.fn();
const postRepairProjectWorkerLink = vi.fn();

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...orig,
    postRepairProjectAssign: (...args: unknown[]) => postRepairProjectAssign(...args),
    postRepairProjectWorkerLink: (...args: unknown[]) => postRepairProjectWorkerLink(...args),
  };
});

function detailWithLinkMaster(name: string, memberId: string): RepairProjectDetailResponse {
  return {
    ...DETAIL_FIXTURE_ACTIVE,
    r: {
      ...DETAIL_FIXTURE_ACTIVE.r,
      team: {
        lead: null,
        executors: [],
        customer: null,
        members: [
          {
            id: memberId,
            userId: null,
            role: "executor",
            status: "active",
            name,
            roleLabel: null,
            scopeLabel: "Весь объект",
            scopeStageL1Ids: [],
            access: "by_link",
            accessLabel: "По ссылке",
            workerLink: null,
          },
        ],
      },
    },
  };
}

describe("worker-link-flow", () => {
  beforeEach(() => {
    postRepairProjectAssign.mockReset();
    postRepairProjectWorkerLink.mockReset();
  });

  it("detects duplicate link-master API errors", () => {
    expect(
      isAssignLinkMasterDuplicateError(
        new RemcardApiError(409, "Такой мастер уже в команде", {
          code: "link_master_duplicate",
        }),
      ),
    ).toBe(true);
    expect(
      isAssignLinkMasterDuplicateError(new RemcardApiError(400, "Такой мастер уже в команде", null)),
    ).toBe(true);
    expect(isAssignLinkMasterDuplicateError(new Error("other"))).toBe(false);
  });

  it("issues worker link after assign to link master", async () => {
    const afterAssign = detailWithLinkMaster("Кристина", "mem-link-1");
    postRepairProjectAssign.mockResolvedValue(afterAssign);
    postRepairProjectWorkerLink.mockResolvedValue({
      publicToken: "tok-new",
      publicUrl: "/api/public/repair-projects/worker/tok-new",
      tokenRevokedAt: null,
      workerLinkSentAt: null,
    });

    const result = await runRepairProjectAssignFlow("pr-1", DETAIL_FIXTURE_ACTIVE, {
      stageId: afterAssign.r.stages[0]!.id,
      wholeStage: true,
      taskIds: ["t2"],
      linkMaster: { displayName: "Кристина" },
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(postRepairProjectWorkerLink).toHaveBeenCalledWith("pr-1", "mem-link-1");
    expect(result.workerLinkTarget).toEqual({ memberId: "mem-link-1", memberName: "Кристина" });
    expect(result.sayMessage).toBe(WORKER_LINK_AFTER_ASSIGN_BANNER);
    const member = result.detail.r.team?.members.find((m) => m.id === "mem-link-1");
    expect(workerLinkHasActiveToken(member?.workerLink)).toBe(true);
  });

  it("returns linkDuplicate without calling onSay path in UI layer", async () => {
    postRepairProjectAssign.mockRejectedValue(
      new RemcardApiError(409, "dup", { code: "link_master_duplicate" }),
    );
    const result = await runRepairProjectAssignFlow("pr-1", DETAIL_FIXTURE_ACTIVE, {
      stageId: "st-1",
      wholeStage: true,
      linkMaster: { displayName: "Кристина" },
    });
    expect(result).toEqual({ ok: false, linkDuplicate: true });
    expect(ASSIGN_LINK_MASTER_DUPLICATE_MESSAGE).toMatch(/уже в команде/);
  });

  it("treats empty token as not revoked and revoked only with tokenRevokedAt", () => {
    expect(workerLinkExplicitlyRevoked({ publicToken: null, tokenRevokedAt: null })).toBe(false);
    expect(workerLinkHasActiveToken({ publicToken: null, tokenRevokedAt: null })).toBe(false);
    expect(
      workerLinkExplicitlyRevoked({
        publicToken: "a",
        tokenRevokedAt: "2026-12-01T00:00:00.000Z",
      }),
    ).toBe(true);
  });
});