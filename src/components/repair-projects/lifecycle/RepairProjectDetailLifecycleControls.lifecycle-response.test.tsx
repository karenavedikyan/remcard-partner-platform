import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectDetailLifecycleControls } from "@/components/repair-projects/lifecycle/RepairProjectDetailLifecycleControls";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import "@/components/repair-projects/repair-projects.global.css";

const push = vi.fn();
const postRepairProjectArchive = vi.fn();
const postRepairProjectTrash = vi.fn();
const postRepairProjectRestore = vi.fn();
const fetchRepairProjectDetail = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...actual,
    postRepairProjectArchive: (...args: unknown[]) => postRepairProjectArchive(...args),
    postRepairProjectTrash: (...args: unknown[]) => postRepairProjectTrash(...args),
    postRepairProjectRestore: (...args: unknown[]) => postRepairProjectRestore(...args),
    fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
    postRepairProjectExport: vi.fn(),
    postRepairProjectUnarchive: vi.fn(),
    deleteRepairProjectPurge: vi.fn(),
    postRepairProjectCopy: vi.fn(),
    postRepairProjectTransfer: vi.fn(),
    deleteRepairProjectTransfer: vi.fn(),
  };
});

describe("RepairProjectDetailLifecycleControls lifecycle API shape", () => {
  beforeEach(() => {
    push.mockReset();
    postRepairProjectArchive.mockReset();
    postRepairProjectTrash.mockReset();
    postRepairProjectRestore.mockReset();
    fetchRepairProjectDetail.mockReset();
    postRepairProjectArchive.mockResolvedValue({ ok: true });
    postRepairProjectTrash.mockResolvedValue({ ok: true });
    postRepairProjectRestore.mockResolvedValue({ ok: true });
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
  });

  it("archive with {ok:true} navigates to list without onDetailChange", async () => {
    const onDetailChange = vi.fn();
    const user = userEvent.setup();
    render(
      <RepairProjectDetailLifecycleControls
        projectId="p1"
        detail={DETAIL_FIXTURE_ACTIVE}
        onDetailChange={onDetailChange}
        onSay={() => {}}
      />,
    );
    await user.click(screen.getByTestId("rt-head-more").querySelector("button")!);
    await user.click(screen.getByTestId("rt-archive"));
    await user.click(screen.getByTestId("rt-archive-yes"));
    expect(postRepairProjectArchive).toHaveBeenCalledWith("p1");
    expect(push).toHaveBeenCalledWith("/projects");
    expect(onDetailChange).not.toHaveBeenCalled();
    expect(fetchRepairProjectDetail).not.toHaveBeenCalled();
  });

  it("trash with {ok:true} navigates to list without onDetailChange", async () => {
    const onDetailChange = vi.fn();
    const user = userEvent.setup();
    render(
      <RepairProjectDetailLifecycleControls
        projectId="p1"
        detail={DETAIL_FIXTURE_ACTIVE}
        onDetailChange={onDetailChange}
        onSay={() => {}}
      />,
    );
    await user.click(screen.getByTestId("rt-head-more").querySelector("button")!);
    await user.click(screen.getByTestId("rt-delete"));
    await user.click(screen.getByTestId("rt-delete-yes"));
    expect(postRepairProjectTrash).toHaveBeenCalledWith("p1");
    expect(push).toHaveBeenCalledWith("/projects");
    expect(onDetailChange).not.toHaveBeenCalled();
  });

  it("restore refetches detail after {ok:true}", async () => {
    const onDetailChange = vi.fn();
    const refreshed: RepairProjectDetailResponse = {
      ...DETAIL_FIXTURE_ACTIVE,
      r: { ...DETAIL_FIXTURE_ACTIVE.r, deletedAt: null },
    };
    fetchRepairProjectDetail.mockResolvedValue(refreshed);
    const user = userEvent.setup();
    render(
      <RepairProjectDetailLifecycleControls
        projectId="p1"
        detail={{
          ...DETAIL_FIXTURE_ACTIVE,
          r: { ...DETAIL_FIXTURE_ACTIVE.r, deletedAt: new Date().toISOString() },
        }}
        onDetailChange={onDetailChange}
        onSay={() => {}}
      />,
    );
    await user.click(screen.getByText("Восстановить"));
    expect(postRepairProjectRestore).toHaveBeenCalledWith("p1");
    expect(fetchRepairProjectDetail).toHaveBeenCalledWith("p1");
    expect(onDetailChange).toHaveBeenCalledWith(refreshed);
    expect(push).not.toHaveBeenCalled();
  });
});