// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RemcardApiError, remcardFetch } from "@/lib/api-client";
import { StoreMaterialRequestsWorkspace } from "@/components/clients/material-requests/StoreMaterialRequestsWorkspace";

vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  remcardFetch: vi.fn(),
}));

const api = vi.mocked(remcardFetch);

const SHEET = {
  number: "ЗМ-031",
  date: "2026-12-01",
  sender: { name: "ООО «Демо»", logoUrl: null },
  projectName: "Квартира 64 м²",
  stageName: "Чистовая отделка",
  workSummary: "Двери",
  fulfillment: "delivery" as const,
  needDate: "2026-12-12",
  deliveryAddress: "Краснодар, ул. Красная, 176",
  comment: "Счёт на ИП",
  specialistName: "Игорь Волков",
  specialistPhone: "+7 918 222 33 44",
  positions: [
    { key: "p1", group: "Двери", title: "Полотно 800", qty: "3 шт" },
    { key: "p2", group: "Двери", title: "Петли", qty: "8 шт" },
  ],
  disclaimer: "Демо",
};

const LIST_ITEM = {
  id: "mr-1",
  number: "ЗМ-031",
  sentAt: "2026-12-10T10:20:00.000Z",
  sellerStatus: "new" as const,
  fulfillment: "delivery" as const,
  positionCount: 2,
  projectName: "Квартира 64 м²",
  stageL1Id: "st1",
  specialistName: "Игорь Волков",
  specialistPhone: "+7 918 222 33 44",
  replyTotal: null,
};

beforeEach(() => {
  api.mockReset();
});

describe("StoreMaterialRequestsWorkspace", () => {
  it("owner: list, reply, edit again, decline", async () => {
    let status: "new" | "replied" = "new";
    let storedReply: unknown = null;
    api.mockImplementation(async (path, init) => {
      const base = path.split("?")[0];
      if (base === "/api/pro/organization/material-requests") {
        return {
          items: [{ ...LIST_ITEM, sellerStatus: status, replyTotal: storedReply ? 21300 : null }],
          newCount: status === "new" ? 1 : 0,
        } as never;
      }
      if (base === "/api/pro/organization") return { organization: { name: "Стройбаза Южная" } } as never;
      if (base === "/api/pro/organization/material-requests/mr-1") {
        return {
          item: {
            id: "mr-1",
            number: "ЗМ-031",
            status,
            canReply: true,
            sheet: SHEET,
            specialist: { name: "Игорь Волков", phone: "+7 918 222 33 44" },
            reply: storedReply,
            chosenForUs: false,
          },
        } as never;
      }
      if (base === "/api/pro/organization/material-requests/mr-1/reply" && init?.method === "POST") {
        const body = JSON.parse(String(init.body));
        if (body.decline) {
          status = "declined" as never;
          storedReply = {
            id: "r2",
            sellerName: "Стройбаза Южная",
            via: "remcard",
            lines: [],
            deliveryRub: 0,
            readyDays: null,
            note: null,
            declined: true,
            declineReason: body.reason ?? "Не можем поставить",
            createdAt: "2026-12-10T13:00:00.000Z",
            totals: { goods: 0, delivery: 0, total: 0, inStock: 0, positions: 2 },
          };
          return { reply: storedReply } as never;
        }
        status = "replied";
        storedReply = {
          id: "r1",
          sellerName: "Стройбаза Южная",
          via: "remcard",
          lines: [{ key: "p1", price: 6900, stock: "yes", sub: null, sum: 20700 }],
          deliveryRub: 600,
          readyDays: 2,
          note: "Ок",
          declined: false,
          declineReason: null,
          createdAt: "2026-12-10T12:00:00.000Z",
          totals: { goods: 20700, delivery: 600, total: 21300, inStock: 1, positions: 2 },
        };
        return { reply: storedReply } as never;
      }
      throw new Error(`unexpected ${path}`);
    });

    const user = userEvent.setup();
    render(<StoreMaterialRequestsWorkspace />);
    expect(await screen.findByTestId("store-mr-card-mr-1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Открыть и ответить" }));
    expect(await screen.findByTestId("store-mr-view")).toBeInTheDocument();
    await user.type(screen.getByTestId("rt-mr-price-0"), "6900");
    await user.selectOptions(screen.getByTestId("rt-mr-stock-1"), "no");
    await user.click(screen.getByTestId("rt-mr-send"));
    await waitFor(() => expect(screen.getByTestId("rt-mr-sent")).toBeInTheDocument());
    await user.click(screen.getByTestId("rt-mr-edit"));
    expect(screen.getByTestId("rt-mr-form")).toBeInTheDocument();
    await user.clear(screen.getByTestId("rt-mr-price-0"));
    await user.type(screen.getByTestId("rt-mr-price-0"), "7000");
    await user.selectOptions(screen.getByTestId("rt-mr-stock-1"), "no");
    await user.click(screen.getByTestId("rt-mr-send"));
    await waitFor(() => expect(screen.getByTestId("rt-mr-sent")).toBeInTheDocument());

  });

  it("owner: decline from new request", async () => {
    let declined = false;
    const declinedReply = {
      id: "r2",
      sellerName: "Стройбаза Южная",
      via: "remcard" as const,
      lines: [],
      deliveryRub: 0,
      readyDays: null,
      note: null,
      declined: true,
      declineReason: "Не можем поставить",
      createdAt: "2026-12-10T13:00:00.000Z",
      totals: { goods: 0, delivery: 0, total: 0, inStock: 0, positions: 2 },
    };
    api.mockImplementation(async (path, init) => {
      const base = path.split("?")[0];
      if (base === "/api/pro/organization/material-requests") {
        return { items: [LIST_ITEM], newCount: declined ? 0 : 1 } as never;
      }
      if (base === "/api/pro/organization") return { organization: { name: "Стройбаза Южная" } } as never;
      if (base === "/api/pro/organization/material-requests/mr-1") {
        return {
          item: {
            id: "mr-1",
            number: "ЗМ-031",
            status: declined ? "declined" : "new",
            canReply: !declined,
            sheet: SHEET,
            specialist: { name: "Игорь Волков", phone: null },
            reply: declined ? declinedReply : null,
            chosenForUs: false,
          },
        } as never;
      }
      if (base === "/api/pro/organization/material-requests/mr-1/reply" && init?.method === "POST") {
        declined = true;
        return { reply: declinedReply } as never;
      }
      throw new Error(`unexpected ${path}`);
    });
    const user = userEvent.setup();
    render(<StoreMaterialRequestsWorkspace />);
    await user.click(await screen.findByRole("button", { name: "Открыть и ответить" }));
    await user.click(screen.getByTestId("rt-mr-decline"));
    await user.click(screen.getByTestId("rt-mr-send"));
    await waitFor(() => expect(screen.getByText(/Причина отказа:/)).toBeInTheDocument());
  });

  it("employee: list without reply actions", async () => {
    api.mockImplementation(async (path) => {
      const base = path.split("?")[0];
      if (base === "/api/pro/organization/material-requests") {
        return { items: [LIST_ITEM], newCount: 1 } as never;
      }
      if (base === "/api/pro/organization") return { organization: { name: "Стройбаза" } } as never;
      if (base === "/api/pro/organization/material-requests/mr-1") {
        return {
          item: {
            id: "mr-1",
            number: "ЗМ-031",
            status: "new",
            canReply: false,
            sheet: SHEET,
            specialist: { name: "Игорь Волков", phone: null },
            reply: null,
            chosenForUs: false,
          },
        } as never;
      }
      throw new Error(`unexpected ${path}`);
    });
    const user = userEvent.setup();
    render(<StoreMaterialRequestsWorkspace />);
    await user.click(await screen.findByRole("button", { name: "Открыть и ответить" }));
    await screen.findByTestId("store-mr-from");
    expect(screen.queryByTestId("rt-mr-send")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rt-mr-decline")).not.toBeInTheDocument();
  });

  it("forbidden list", async () => {
    api.mockRejectedValueOnce(new RemcardApiError(403, "Forbidden"));
    render(<StoreMaterialRequestsWorkspace />);
    expect(await screen.findByText(/Нет доступа к заявкам/)).toBeInTheDocument();
  });
});