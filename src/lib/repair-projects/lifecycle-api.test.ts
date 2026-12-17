// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteRepairProjectPurge,
  fetchRepairProjectEvents,
  fetchRepairProjects,
  postRepairProjectArchive,
  postRepairProjectsBulk,
  postRepairProjectCopy,
  postRepairProjectExport,
  postRepairProjectImport,
  postRepairProjectTransfer,
  fetchRepairProjectIncomingTransfers,
  patchRepairProjectRights,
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
    remcardFetch.mockResolvedValue({ ok: true });
    await expect(postRepairProjectArchive("p1")).resolves.toEqual({ ok: true });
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
    remcardFetch.mockResolvedValue({ ok: true });
    await expect(deleteRepairProjectPurge("p1")).resolves.toEqual({ ok: true });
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

  it("copy posts to copy subpath", async () => {
    remcardFetch.mockResolvedValue({ id: "copy1" });
    await postRepairProjectCopy("p1");
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/p1/copy", { method: "POST" });
  });

  it("transfer posts body", async () => {
    remcardFetch.mockResolvedValue({ viewer: {}, r: {} });
    await postRepairProjectTransfer("p1", { to: "link" });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/p1/transfer", {
      method: "POST",
      body: { to: "link" },
    });
  });

  it("patch rights validates M8 response shape", async () => {
    remcardFetch.mockResolvedValue({
      ok: true,
      downloadForWorkers: false,
      leadSeesTeamWork: true,
      leadEditsTeamWork: true,
    });
    await expect(
      patchRepairProjectRights("p1", { leadEditsTeamWork: true }),
    ).resolves.toEqual({
      ok: true,
      downloadForWorkers: false,
      leadSeesTeamWork: true,
      leadEditsTeamWork: true,
    });
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/p1/rights", {
      method: "PATCH",
      body: { leadEditsTeamWork: true },
    });
  });

  it("incoming transfers collection path", async () => {
    remcardFetch.mockResolvedValue({ items: [] });
    await fetchRepairProjectIncomingTransfers();
    expect(remcardFetch).toHaveBeenCalledWith("/api/pro/repair-projects/transfers/incoming");
  });

  it("import uses multipart path", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "imp1" }),
    });
    const file = new File(["x"], "a.zip", { type: "application/zip" });
    await postRepairProjectImport(file);
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/remcard/api/pro/repair-projects/import",
      expect.objectContaining({ method: "POST" }),
    );
  });
});