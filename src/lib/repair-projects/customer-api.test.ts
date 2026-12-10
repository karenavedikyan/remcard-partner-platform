import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteRepairProjectStageExtra,
  postPublicRepairProjectExtraAnswer,
  postPublicRepairProjectStageReturn,
  postRepairProjectProgressLinkRevoke,
  postRepairProjectProgressLinkSend,
  postRepairProjectStageSubmit,
} from "@/lib/repair-projects/api";

const remcardFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
}));

describe("repair-projects customer API paths", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
    remcardFetch.mockResolvedValue({});
  });

  it("uses progress-link send and revoke", async () => {
    await postRepairProjectProgressLinkSend("pr-1");
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/progress-link/send",
      { method: "POST", body: {} },
    );

    await postRepairProjectProgressLinkRevoke("pr-1");
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/progress-link/revoke",
      { method: "POST", body: {} },
    );
  });

  it("DELETE extra and public answer/return bodies match backend", async () => {
    await deleteRepairProjectStageExtra("pr-1", "st-1", "ex-1");
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/stages/st-1/extras/ex-1",
      { method: "DELETE" },
    );

    await postPublicRepairProjectStageReturn("tok", "st-1", { comment: "Правки" });
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/public/repair-projects/tok/stages/st-1/return",
      { method: "POST", body: { comment: "Правки" } },
    );

    await postPublicRepairProjectExtraAnswer("tok", "ex-1", { decision: "accept" });
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/public/repair-projects/tok/extras/ex-1/answer",
      { method: "POST", body: { decision: "accept" } },
    );
  });

  it("POST stage submit forwards confirmOpenTasks in body", async () => {
    await postRepairProjectStageSubmit("pr-1", "st-1", {
      comment: "готово",
      confirmOpenTasks: true,
    });
    expect(remcardFetch).toHaveBeenCalledWith(
      "/api/pro/repair-projects/pr-1/stages/st-1/submit",
      { method: "POST", body: { comment: "готово", confirmOpenTasks: true } },
    );
  });
});