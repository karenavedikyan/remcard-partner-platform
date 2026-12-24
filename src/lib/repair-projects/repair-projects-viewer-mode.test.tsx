import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RepairProjectListResponse } from "@/lib/repair-projects/types";
import {
  publishRepairProjectsListMeta,
  resetRepairProjectsListMetaForTests,
  useRepairProjectsStaffGate,
} from "@/lib/repair-projects/repair-projects-viewer-mode";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

const fetchRepairProjects = vi.fn();

vi.mock("@/lib/repair-projects/api", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repair-projects/api")>();
  return {
    ...orig,
    fetchRepairProjects: (...args: unknown[]) => fetchRepairProjects(...args),
  };
});

function listMeta(viewerMode: RepairProjectListResponse["viewerMode"]): RepairProjectListResponse {
  return {
    viewerMode,
    projects: [],
    counts: { all: 0, action: 0, active: 0, done: 0, archive: 0, trash: 0 },
  };
}

describe("useRepairProjectsStaffGate", () => {
  beforeEach(() => {
    resetRepairProjectsListMetaForTests();
    replace.mockReset();
    fetchRepairProjects.mockReset();
  });

  it("redirects after listMeta arrives as staff (ignores stale lead hint for access)", async () => {
    publishRepairProjectsListMeta(listMeta("lead"));
    const { result, rerender } = renderHook(
      ({ meta, loading }: { meta: RepairProjectListResponse | null; loading: boolean }) =>
        useRepairProjectsStaffGate({ listMeta: meta, listMetaLoading: loading }),
      { initialProps: { meta: null as RepairProjectListResponse | null, loading: true } },
    );
    expect(result.current).toBe("pending");

    rerender({ meta: listMeta("staff"), loading: false });
    await waitFor(() => expect(result.current).toBe("redirecting"));
    expect(replace).toHaveBeenCalledWith("/projects");
  });

  it("allows lead after fetch despite stale staff tab hint", async () => {
    publishRepairProjectsListMeta(listMeta("staff"));
    fetchRepairProjects.mockResolvedValue(listMeta("lead"));

    const { result } = renderHook(() => useRepairProjectsStaffGate());

    await waitFor(() => expect(result.current).toBe("allowed"));
    expect(replace).not.toHaveBeenCalled();
    expect(fetchRepairProjects).toHaveBeenCalledTimes(1);
  });

  it("redirects staff on wizard fetch despite stale lead tab hint", async () => {
    publishRepairProjectsListMeta(listMeta("lead"));
    fetchRepairProjects.mockResolvedValue(listMeta("staff"));

    const { result } = renderHook(() => useRepairProjectsStaffGate());

    await waitFor(() => expect(result.current).toBe("redirecting"));
    expect(replace).toHaveBeenCalledWith("/projects");
  });

  it("allows staff with canCreateProjects on wizard pages", async () => {
    fetchRepairProjects.mockResolvedValue({
      ...listMeta("staff"),
      canCreateProjects: true,
    });

    const { result } = renderHook(() => useRepairProjectsStaffGate());

    await waitFor(() => expect(result.current).toBe("allowed"));
    expect(replace).not.toHaveBeenCalled();
  });
});