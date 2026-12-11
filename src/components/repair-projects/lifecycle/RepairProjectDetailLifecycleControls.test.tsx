import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepairProjectDetailLifecycleControls } from "@/components/repair-projects/lifecycle/RepairProjectDetailLifecycleControls";
import { DETAIL_FIXTURE_ACTIVE } from "@/lib/repair-projects/detail-fixtures";
import type { RepairProjectDetailResponse } from "@/lib/repair-projects/detail-types";
import "@/components/repair-projects/repair-projects.global.css";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const postRepairProjectCopy = vi.fn();
const postRepairProjectUnarchive = vi.fn();
const fetchRepairProjectDetail = vi.fn();

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...actual,
    postRepairProjectCopy: (...args: unknown[]) => postRepairProjectCopy(...args),
    postRepairProjectExport: vi.fn(),
    postRepairProjectArchive: vi.fn(),
    postRepairProjectTrash: vi.fn(),
    postRepairProjectUnarchive: (...args: unknown[]) => postRepairProjectUnarchive(...args),
    postRepairProjectRestore: vi.fn(),
    deleteRepairProjectPurge: vi.fn(),
    postRepairProjectTransfer: vi.fn(),
    deleteRepairProjectTransfer: vi.fn(),
    fetchRepairProjectDetail: (...args: unknown[]) => fetchRepairProjectDetail(...args),
  };
});

function leadDetail(overrides: Partial<RepairProjectDetailResponse["r"]> = {}): RepairProjectDetailResponse {
  return {
    ...DETAIL_FIXTURE_ACTIVE,
    r: { ...DETAIL_FIXTURE_ACTIVE.r, ...overrides },
  };
}

describe("RepairProjectDetailLifecycleControls head more menu", () => {
  beforeEach(() => {
    push.mockReset();
    postRepairProjectCopy.mockReset();
    postRepairProjectUnarchive.mockReset();
    fetchRepairProjectDetail.mockReset();
    postRepairProjectUnarchive.mockResolvedValue({ ok: true });
    fetchRepairProjectDetail.mockResolvedValue(DETAIL_FIXTURE_ACTIVE);
  });

  it("navigates to copy with say query", async () => {
    postRepairProjectCopy.mockResolvedValue({ id: "pr-copy" });
    const user = userEvent.setup();
    render(
      <RepairProjectDetailLifecycleControls
        projectId="p1"
        detail={leadDetail()}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    await user.click(screen.getByTestId("rt-head-more").querySelector("button")!);
    await user.click(screen.getByTestId("rt-copy"));
    const dialogYes = await screen.findByTestId("rt-copy-yes");
    await user.click(dialogYes);
    expect(push).toHaveBeenCalledWith(
      "/projects/pr-copy?say=" +
        encodeURIComponent("Копия создана как черновик. Укажите заказчика и адрес."),
    );
  });

  it("opens more menu with lead actions", async () => {
    const user = userEvent.setup();
    render(
      <RepairProjectDetailLifecycleControls
        projectId="p1"
        detail={leadDetail()}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    expect(screen.getByTestId("rt-export")).toBeTruthy();
    await user.click(screen.getByTestId("rt-head-more").querySelector("button")!);
    const menu = screen.getByTestId("rt-head-more");
    expect(within(menu).getByTestId("rt-copy")).toBeTruthy();
    expect(within(menu).getByTestId("rt-xfer")).toBeTruthy();
    expect(within(menu).queryByTestId("rt-delete")).toBeTruthy();
  });

  it("executor sees no more menu", () => {
    render(
      <RepairProjectDetailLifecycleControls
        projectId="p1"
        detail={{
          ...leadDetail(),
          viewer: { ...DETAIL_FIXTURE_ACTIVE.viewer, isLead: false, role: "executor" },
        }}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    expect(screen.queryByTestId("rt-head-more")).toBeNull();
  });

  it("archived project shows restore in more instead of archive", async () => {
    const onDetailChange = vi.fn();
    const user = userEvent.setup();
    render(
      <RepairProjectDetailLifecycleControls
        projectId="p1"
        detail={leadDetail({ archivedAt: "2026-12-01T00:00:00.000Z" })}
        onDetailChange={onDetailChange}
        onSay={() => {}}
      />,
    );
    await user.click(screen.getByTestId("rt-head-more").querySelector("button")!);
    expect(screen.getByTestId("rt-restore")).toBeTruthy();
    expect(screen.queryByTestId("rt-archive")).toBeNull();
    await user.click(screen.getByTestId("rt-restore"));
    expect(postRepairProjectUnarchive).toHaveBeenCalledWith("p1");
    expect(fetchRepairProjectDetail).toHaveBeenCalledWith("p1");
    expect(onDetailChange).toHaveBeenCalledWith(DETAIL_FIXTURE_ACTIVE);
  });

  it("trash shows restore without more menu", () => {
    render(
      <RepairProjectDetailLifecycleControls
        projectId="p1"
        detail={leadDetail({ deletedAt: new Date().toISOString() })}
        onDetailChange={() => {}}
        onSay={() => {}}
      />,
    );
    expect(screen.queryByTestId("rt-head-more")).toBeNull();
    expect(screen.getByText("Восстановить")).toBeTruthy();
    expect(screen.getByTestId("rt-purge")).toBeTruthy();
  });
});