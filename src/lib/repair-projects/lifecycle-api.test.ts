// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteRepairProjectPurge,
  fetchRepairProjectEvents,
  fetchRepairProjects,
  postRepairProjectArchive,
  postRepairProjectsBulk,
  postRepairProjectExport,
} from "@/lib/repair-projects/api";

const remcardFetch = vi.fn();
const remcardFetchBlob = vi.fn();

vi.mock("@/lib/api-client", () => ({
  remcardFetch: (...args: unknown[]) => remcardFetch(...args),
  remcardFetchBlob: (...args: unknown[]) => remcardFetchBlob(...args),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
}));

describe("lifecycle api client", () => {
  beforeEach(() => {
    remcardFetch.mockReset();
    remcardFetchBlob.mockReset();
  });

  it("fetchRepairProjects passes scope query", async () => {
    remcardFetch.mockResolvedValue({ projects: [], counts: {} });
    await fetchRepairProjects("archive");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects?scope=archive");
    await fetchRepairProjects("active");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects");
  });

  it("posts archive on project path", async () => {
    remcardFetch.mockResolvedValue({ viewer: {}, r: { id: "p1" } });
    await postRepairProjectArchive("p1");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/p1/archive", {
      method: "POST",
    });
  });

  it("posts bulk at collection path", async () => {
    remcardFetch.mockResolvedValue({ done: [], skipped: [] });
    await postRepairProjectsBulk({ action: "trash", ids: ["a"] });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/bulk", {
      method: "POST",
      body: { action: "trash", ids: ["a"] },
    });
  });

  it("delete purge uses purge subpath", async () => {
    remcardFetch.mockResolvedValue({});
    await deleteRepairProjectPurge("p1");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/p1/purge", {
      method: "DELETE",
    });
  });

  it("fetch events", async () => {
    remcardFetch.mockResolvedValue([]);
    await fetchRepairProjectEvents("p1");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/p1/events");
  });

  it("export uses blob POST", async () => {
    remcardFetchBlob.mockResolvedValue({ blob: new Blob(), filename: "x.pdf" });
    await postRepairProjectExport("p1", { version: "customer", format: "pdf" });
    expect(remcardFetchBlob).toHaveBeenCalledWith("/api/pro/repair-projects/p1/export", {
      method: "POST",
      body: { version: "customer", format: "pdf" },
    });
  });
});