import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BusinessOwnerHomeDashboard } from "./BusinessOwnerHomeDashboard";

vi.mock("@/lib/clients-parity/receiving-appeals-api", () => ({
  fetchReceivingAppealsWorkspace: vi.fn(async () => ({
    ok: true,
    data: { appeals: [], readOnly: false },
  })),
  receivingListHasMore: vi.fn(() => false),
  isReceivingAppealActive: () => true,
  RECEIVING_SYSTEM_STAGE: { NEW: "sys_new", REFUSED: "sys_refused", RETURN: "sys_return" },
}));

vi.mock("@/lib/partner-1c-catalog/api", () => ({
  fetchPartnerCatalogListClient: vi.fn(async () => ({
    listMeta: { counts: { live: 0 } },
  })),
}));

vi.mock("@/lib/repair-projects/api", () => ({
  fetchRepairProjects: vi.fn(async () => ({ projects: [] })),
  fetchRepairProjectsTasksBoard: vi.fn(async () => ({ groups: [] })),
}));

vi.mock("@/lib/api-client", () => ({
  remcardFetch: vi.fn(),
  RemcardApiError: class RemcardApiError extends Error {
    status: number;
    constructor(message: string, status = 500) {
      super(message);
      this.status = status;
    }
  },
}));

const { remcardFetch } = await import("@/lib/api-client");
const { fetchPartnerCatalogListClient } = await import("@/lib/partner-1c-catalog/api");
const { fetchReceivingAppealsWorkspace, receivingListHasMore } = await import(
  "@/lib/clients-parity/receiving-appeals-api"
);

const contextTwoBranches = {
  role: "ORG_OWNER",
  branches: [
    { id: "b1", name: "A", city: "K", address: "1" },
    { id: "b2", name: "B", city: "K", address: "2" },
  ],
};

describe("BusinessOwnerHomeDashboard load lifecycle", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(remcardFetch).mockReset();
    vi.mocked(fetchReceivingAppealsWorkspace).mockReset();
    vi.mocked(fetchReceivingAppealsWorkspace).mockResolvedValue({
      ok: true,
      data: { appeals: [], readOnly: false },
    });
    vi.mocked(receivingListHasMore).mockReset();
    vi.mocked(receivingListHasMore).mockReturnValue(false);
    vi.mocked(fetchPartnerCatalogListClient).mockReset();
    vi.mocked(fetchPartnerCatalogListClient).mockResolvedValue({
      listMeta: { counts: { live: 0 } },
    } as never);
    sessionStorage.clear();
  });

  it("clears sales figure while reloading after branch select", async () => {
    vi.mocked(remcardFetch).mockImplementation((path: string) => {
      if (path.includes("/api/pro/context")) {
        return Promise.resolve(contextTwoBranches);
      }
      if (path.includes("branchId=b2")) {
        return new Promise((resolve) => {
          setTimeout(
            () =>
              resolve({
                partnerType: "STORE",
                activeBranchLabel: "Second label",
                selectedBranchId: "b2",
                metrics: {
                  primary: { state: "ok", value: 2 },
                  secondary: { state: "empty" },
                  tertiary: { state: "empty" },
                },
              }),
            40,
          );
        });
      }
      if (path.includes("/api/store/orders")) {
        return Promise.resolve({
          orders: [],
          pagination: { limit: 1, hasMore: false, nextCursor: null },
        });
      }
      if (path.includes("/api/partnership/list")) {
        return Promise.resolve({ partnerships: [] });
      }
      return Promise.resolve({
        partnerType: "STORE",
        activeBranchLabel: "First label",
        selectedBranchId: "b1",
        metrics: {
          primary: { state: "ok", value: 1 },
          secondary: { state: "empty" },
          tertiary: { state: "empty" },
        },
      });
    });

    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);
    await waitFor(() => expect(screen.getByTestId("business-home-branch-select")).toBeTruthy());
    await waitFor(() =>
      expect(screen.getByTestId("ld-tile-wallet").textContent).toContain("1"),
    );
    await userEvent.selectOptions(screen.getByTestId("business-home-branch-select"), "b2");
    await waitFor(() =>
      expect(screen.getByTestId("ld-tile-wallet").textContent).toContain("2"),
    );
  });

  it("retry button refetches metrics after failure", async () => {
    vi.mocked(remcardFetch).mockImplementation((path: string) => {
      if (path.includes("/api/pro/context")) {
        return Promise.resolve(contextTwoBranches);
      }
      if (path.includes("/api/store/orders")) {
        return Promise.resolve({
          orders: [],
          pagination: { limit: 1, hasMore: false, nextCursor: null },
        });
      }
      if (path.includes("/api/partnership/list")) {
        return Promise.resolve({ partnerships: [] });
      }
      if (path.includes("/api/pro/business-home/metrics")) {
        return Promise.reject(new Error("network"));
      }
      return Promise.reject(new Error("network"));
    });
    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Обновить показатели/ })).toBeTruthy(),
    );

    vi.mocked(remcardFetch).mockImplementation((path: string) => {
      if (path.includes("/api/pro/context")) {
        return Promise.resolve(contextTwoBranches);
      }
      return Promise.resolve({
        partnerType: "STORE",
        activeBranchLabel: "OK",
        metrics: {
          primary: { state: "ok", value: 3 },
          secondary: { state: "empty" },
          tertiary: { state: "empty" },
        },
      });
    });
    await userEvent.click(screen.getByRole("button", { name: /Обновить показатели/ }));
    await waitFor(() =>
      expect(screen.getByTestId("ld-tile-wallet").textContent).toContain("3"),
    );
  });

  it("clears supplemental tile numbers while reloading after branch select", async () => {
    vi.mocked(fetchPartnerCatalogListClient).mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(
            () =>
              resolve({
                listMeta: {
                  counts: { live: 41 },
                },
              } as never),
            60,
          );
        }),
    );

    vi.mocked(remcardFetch).mockImplementation((path: string) => {
      if (path.includes("/api/pro/context")) {
        return Promise.resolve(contextTwoBranches);
      }
      if (path.includes("branchId=b2")) {
        return Promise.resolve({
          partnerType: "STORE",
          activeBranchLabel: "Second label",
          selectedBranchId: "b2",
          metrics: {
            primary: { state: "ok", value: 2 },
            secondary: { state: "empty" },
            tertiary: { state: "empty" },
          },
        });
      }
      if (path.includes("/api/store/orders")) {
        return Promise.resolve({
          orders: [],
          pagination: { limit: 1, hasMore: false, nextCursor: null },
        });
      }
      if (path.includes("/api/partnership/list")) {
        return Promise.resolve({ partnerships: [] });
      }
      return Promise.resolve({
        partnerType: "STORE",
        activeBranchLabel: "First label",
        selectedBranchId: "b1",
        metrics: {
          primary: { state: "ok", value: 1 },
          secondary: { state: "empty" },
          tertiary: { state: "empty" },
        },
      });
    });

    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);
    await waitFor(() =>
      expect(screen.getByTestId("ld-tile-goods").textContent).toContain("41"),
    );
    await userEvent.selectOptions(screen.getByTestId("business-home-branch-select"), "b2");
    await waitFor(() =>
      expect(screen.getByTestId("ld-tile-goods").textContent).not.toContain("41"),
    );
  });

  it("omits clients tile count when appeals workspace has nextCursor", async () => {
    vi.mocked(fetchReceivingAppealsWorkspace).mockResolvedValue({
      ok: true,
      data: {
        appeals: [{ id: "a", stageId: "sys_new" } as never],
        readOnly: false,
        nextCursor: "page-2",
      },
    });
    vi.mocked(receivingListHasMore).mockReturnValue(true);

    vi.mocked(remcardFetch).mockImplementation((path: string) => {
      if (path.includes("/api/pro/context")) {
        return Promise.resolve(contextTwoBranches);
      }
      if (path.includes("/api/store/orders")) {
        return Promise.resolve({
          orders: [],
          pagination: { limit: 1, hasMore: false, nextCursor: null },
        });
      }
      if (path.includes("/api/partnership/list")) {
        return Promise.resolve({ partnerships: [] });
      }
      return Promise.resolve({
        partnerType: "STORE",
        activeBranchLabel: "First label",
        selectedBranchId: "b1",
        metrics: {
          primary: { state: "ok", value: 1 },
          secondary: { state: "empty" },
          tertiary: { state: "empty" },
        },
      });
    });

    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);
    await waitFor(() => expect(screen.getByTestId("ld-tile-clients")).toBeTruthy());
    expect(screen.getByTestId("ld-tile-clients").textContent).not.toMatch(/\b1\b/);
  });

  it("shows catalog live count on goods tile", async () => {
    vi.mocked(fetchPartnerCatalogListClient).mockResolvedValue({
      listMeta: {
        totalModels: 99,
        counts: { live: 12 },
      },
    } as never);

    vi.mocked(remcardFetch).mockImplementation((path: string) => {
      if (path.includes("/api/pro/context")) {
        return Promise.resolve(contextTwoBranches);
      }
      if (path.includes("/api/store/orders")) {
        return Promise.resolve({
          orders: [],
          pagination: { limit: 1, hasMore: false, nextCursor: null },
        });
      }
      if (path.includes("/api/partnership/list")) {
        return Promise.resolve({ partnerships: [] });
      }
      return Promise.resolve({
        partnerType: "STORE",
        activeBranchLabel: "First label",
        selectedBranchId: "b1",
        metrics: {
          primary: { state: "ok", value: 1 },
          secondary: { state: "empty" },
          tertiary: { state: "empty" },
        },
      });
    });

    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);
    await waitFor(() =>
      expect(screen.getByTestId("ld-tile-goods").textContent).toContain("12"),
    );
    expect(screen.getByTestId("ld-tile-goods").textContent).not.toContain("99");
  });

  it("shows partial metric failure without treating needs_branch as numeric zero", async () => {
    vi.mocked(remcardFetch).mockImplementation((path: string) => {
      if (path.includes("/api/pro/context")) {
        return Promise.resolve(contextTwoBranches);
      }
      return Promise.resolve({
        partnerType: "STORE",
        activeBranchLabel: null,
        metrics: {
          primary: { state: "needs_branch", message: "Pick branch" },
          secondary: { state: "ok", value: 2 },
          tertiary: { state: "error", message: "Ops failed" },
        },
      });
    });
    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);
    await waitFor(() => expect(screen.getByTestId("ld-home")).toBeTruthy());
    expect(screen.getByTestId("ld-tile-wallet").textContent).not.toMatch(/\b2\b/);
    expect(screen.getByRole("button", { name: /Обновить показатели/ })).toBeTruthy();
  });
});
