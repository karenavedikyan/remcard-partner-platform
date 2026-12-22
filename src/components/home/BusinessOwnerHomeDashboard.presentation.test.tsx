import "@testing-library/jest-dom/vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BusinessOwnerHomeDashboard } from "./BusinessOwnerHomeDashboard";

vi.mock("@/lib/clients-parity/receiving-appeals-api", () => ({
  fetchReceivingAppealsWorkspace: vi.fn(async () => ({
    ok: true,
    data: { appeals: [], readOnly: false },
  })),
  isReceivingAppealActive: () => true,
  RECEIVING_SYSTEM_STAGE: {
    NEW: "sys_new",
    REFUSED: "sys_refused",
    RETURN: "sys_return",
    PAID: "sys_paid",
    SHIPPED: "sys_shipped",
  },
}));

vi.mock("@/lib/partner-1c-catalog/api", () => ({
  fetchPartnerCatalogListClient: vi.fn(async () => ({
    listMeta: { totalModels: 0 },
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

describe("BusinessOwnerHomeDashboard", () => {
  beforeEach(() => {
    vi.mocked(remcardFetch).mockReset();
  });

  it("renders store hero and maps metrics", async () => {
    vi.mocked(remcardFetch).mockResolvedValue({
      partnerType: "STORE",
      activeBranchLabel: "ул. 1, Краснодар",
      metrics: {
        primary: { state: "ok", value: 3 },
        secondary: { state: "ok", value: 2 },
        tertiary: { state: "empty" },
      },
    });

    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);

    expect(screen.getByTestId("home-supplemental-skeleton")).toBeInTheDocument();

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 2, name: /Начните с продажи по рекомендации/ }),
      ).toBeTruthy(),
    );
    expect(screen.getByRole("link", { name: /Проверить сертификат/ })).toHaveAttribute(
      "href",
      "/scanner",
    );
    await waitFor(() => expect(screen.getByTestId("ld-home")).toBeTruthy());
    expect(screen.getByTestId("ld-tile-wallet").textContent).toContain("3");
  });

  it("renders company hero and invite CTA", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (String(path).includes("/api/partnership/list")) {
        return { partnerships: [] };
      }
      return {
        partnerType: "COMPANY",
        activeBranchLabel: null,
        metrics: {
          primary: { state: "empty" },
          secondary: { state: "ok", value: 4 },
          tertiary: { state: "ok", value: 1 },
        },
      };
    });

    render(<BusinessOwnerHomeDashboard partnerType="COMPANY" />);

    expect(screen.getByTestId("home-supplemental-skeleton")).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getByRole("link", { name: /Пригласить сотрудника/ })).toHaveAttribute(
        "href",
        "/profile?section=team",
      ),
    );
    await waitFor(() => expect(screen.getByTestId("ld-home")).toBeTruthy());
    expect(screen.getByTestId("ld-tile-clients")).toBeTruthy();
  });

  it("shows retry when metrics request fails", async () => {
    vi.mocked(remcardFetch).mockRejectedValue(new Error("network"));
    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Обновить показатели/ })).toBeTruthy(),
    );
  });

  it("surfaces needs_branch for sales without showing zero on wallet tile", async () => {
    vi.mocked(remcardFetch).mockImplementation(async (path: string) => {
      if (String(path).includes("/api/pro/context")) {
        return {
          role: "ORG_OWNER",
          branches: [{ id: "b1", name: "Центр", city: "Краснодар" }],
        };
      }
      if (String(path).includes("/api/pro/business-home/metrics")) {
        return {
          partnerType: "STORE",
          activeBranchLabel: null,
          metrics: {
            primary: {
              state: "needs_branch",
              message: "Выберите текущий филиал, чтобы увидеть продажи за сегодня",
            },
            secondary: { state: "empty" },
            tertiary: { state: "empty" },
          },
        };
      }
      if (String(path).includes("/api/store/orders")) {
        return { orders: [], pagination: { limit: 1, hasMore: false, nextCursor: null } };
      }
      if (String(path).includes("/api/partnership/list")) {
        return { partnerships: [] };
      }
      throw new Error(path);
    });
    render(<BusinessOwnerHomeDashboard partnerType="STORE" />);
    await waitFor(() => expect(screen.getByTestId("business-home-branch-select")).toBeTruthy());
    expect(screen.getByTestId("ld-tile-wallet").textContent).not.toMatch(/\b0\b/);
  });
});
