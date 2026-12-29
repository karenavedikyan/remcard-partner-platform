// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { ClientsRequestsWorkspace } from "@/components/clients/requests/ClientsRequestsWorkspace";

vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  remcardFetch: vi.fn(),
}));

const api = vi.mocked(remcardFetch);

const LEAD_ROW = {
  id: "as-1",
  status: "SENT" as const,
  refuseReason: null,
  createdAt: "2026-12-10T10:00:00.000Z",
  lead: {
    id: "lead-1",
    createdAt: "2026-12-10T09:55:00.000Z",
    category: "Двери",
    stage: "Замер",
    comment: "Позвоните",
    addressCity: "Краснодар",
    contactVia: "telegram",
    clientUserId: "user-1",
    clientUser: { displayName: "Анна" },
  },
};

beforeEach(() => {
  api.mockReset();
});

describe("ClientsRequestsWorkspace site leads", () => {
  it("owner: list, status, refuse, reply; 403 view-only; guest lead", async () => {
    const user = userEvent.setup();
    let status: typeof LEAD_ROW.status = "SENT";
    api.mockImplementation(async (path, init) => {
      const base = path.split("?")[0];
      if (base === "/api/leads") {
        return {
          assignments: [{ ...LEAD_ROW, status }],
          total: 1,
        } as never;
      }
      if (base === "/api/leads/lead-1" && (!init?.method || init.method === "GET")) {
        return { ...LEAD_ROW.lead, status } as never;
      }
      if (base === "/api/leads/lead-1/status" && init?.method === "PATCH") {
        const body = JSON.parse(String(init.body));
        status = body.status;
        return {} as never;
      }
      if (base === "/api/leads/lead-1/replies" && init?.method === "GET") {
        return { replies: [] } as never;
      }
      if (base === "/api/leads/lead-1/replies" && init?.method === "POST") {
        return {} as never;
      }
      throw new Error(`unexpected ${path}`);
    });

    render(<ClientsRequestsWorkspace includeMaterialRequests={false} />);
    expect(await screen.findByTestId("site-lead-card-lead-1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Открыть и ответить/i }));
    await user.click(screen.getByTestId("site-lead-accept"));
    await waitFor(() =>
      expect(screen.getByTestId("site-lead-status")).toHaveTextContent("Принята"),
    );

    await user.click(screen.getAllByRole("button", { name: /^Отказать$/i })[0]);
    await user.type(screen.getByTestId("site-lead-refuse-input"), "Нет ресурса");
    const refuseForm = screen.getByTestId("site-lead-refuse");
    await user.click(within(refuseForm).getByRole("button", { name: /^Отказать$/i }));
    await waitFor(() =>
      expect(screen.getByTestId("site-lead-status")).toHaveTextContent("Отказ"),
    );
  });

  it("403 on detail hides actions and reply field", async () => {
    const user = userEvent.setup();
    api.mockImplementation(async (path) => {
      const base = path.split("?")[0];
      if (base === "/api/leads") {
        return { assignments: [LEAD_ROW], total: 1 } as never;
      }
      if (base === "/api/leads/lead-1") {
        throw new RemcardApiError(403, "forbidden");
      }
      throw new Error(`unexpected ${path}`);
    });

    render(<ClientsRequestsWorkspace includeMaterialRequests={false} />);
    await user.click(await screen.findByRole("button", { name: /Открыть/i }));
    expect(screen.queryByTestId("site-lead-accept")).toBeNull();
    expect(screen.queryByTestId("site-lead-reply-input")).toBeNull();
    expect(screen.getByText(/только просмотр/i)).toBeInTheDocument();
  });

  it("guest lead shows notice instead of reply", async () => {
    const user = userEvent.setup();
    api.mockImplementation(async (path) => {
      const base = path.split("?")[0];
      if (base === "/api/leads") {
        return {
          assignments: [
            {
              ...LEAD_ROW,
              lead: { ...LEAD_ROW.lead, clientUserId: null, clientUser: null },
            },
          ],
          total: 1,
        } as never;
      }
      if (base === "/api/leads/lead-1") {
        return LEAD_ROW.lead as never;
      }
      throw new Error(`unexpected ${path}`);
    });

    render(<ClientsRequestsWorkspace includeMaterialRequests={false} />);
    await user.click(await screen.findByRole("button", { name: /Открыть/i }));
    expect(
      screen.getByText("Клиент оставил заявку без входа на сайт, ответить из кабинета нельзя"),
    ).toBeInTheDocument();
  });

  it("shows Russian stage names for comma-separated site codes (no raw codes on screen)", async () => {
    const user = userEvent.setup();
    api.mockImplementation(async (path) => {
      const base = path.split("?")[0];
      if (base === "/api/leads") {
        return {
          assignments: [
            {
              ...LEAD_ROW,
              lead: { ...LEAD_ROW.lead, stage: "ROUGH,ENGINEERING" },
            },
          ],
          total: 1,
        } as never;
      }
      if (base === "/api/leads/lead-1") {
        return { ...LEAD_ROW.lead, stage: "ROUGH,ENGINEERING" } as never;
      }
      if (base === "/api/leads/lead-1/replies") {
        return { replies: [] } as never;
      }
      throw new Error(`unexpected ${path}`);
    });

    render(<ClientsRequestsWorkspace includeMaterialRequests={false} />);
    const card = await screen.findByTestId("site-lead-card-lead-1");
    expect(card).toHaveTextContent("Черновые работы, Инженерные работы");
    expect(card).not.toHaveTextContent("ROUGH");
    expect(card).not.toHaveTextContent("ENGINEERING");

    await user.click(screen.getByRole("button", { name: /Открыть/i }));
    const view = await screen.findByTestId("site-lead-view");
    expect(view).toHaveTextContent("Черновые работы, Инженерные работы");
    expect(view).not.toHaveTextContent("ROUGH");
    expect(view).not.toHaveTextContent("ENGINEERING");
  });

  it("opens initial lead from deep link id", async () => {
    api.mockImplementation(async (path) => {
      const base = path.split("?")[0];
      if (base === "/api/leads") {
        return { assignments: [LEAD_ROW], total: 1 } as never;
      }
      if (base === "/api/leads/lead-1") {
        return LEAD_ROW.lead as never;
      }
      if (base === "/api/leads/lead-1/replies") {
        return { replies: [] } as never;
      }
      throw new Error(`unexpected ${path}`);
    });

    render(<ClientsRequestsWorkspace includeMaterialRequests={false} initialSiteLeadId="lead-1" />);
    expect(await screen.findByTestId("site-lead-view")).toBeInTheDocument();
  });
});