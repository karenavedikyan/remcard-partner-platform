/**
 * @vitest-environment jsdom
 * З-6: публичная страница /zakupka/{token} (только global fetch).
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicDoorPurchaseGetResponse } from "@/lib/organization-door-purchases/types";
import { DoorPurchasePublicView } from "./DoorPurchasePublicView";

const TOKEN = "e2e-door-public";

function sentPayload(overrides?: Partial<PublicDoorPurchaseGetResponse>): PublicDoorPurchaseGetResponse {
  return {
    status: "sent",
    title: "Двери и проёмы",
    seller: "Оптовик",
    from: "ООО Тест",
    lines: [
      { k: "box", name: "Короб", unit: "шт", qty: 2 },
      { k: "hinge", name: "Петля", unit: "шт", qty: 4 },
    ],
    answer: null,
    invoice: null,
    ...overrides,
  };
}

function installPublicFetch(handlers: {
  get?: () => PublicDoorPurchaseGetResponse | { status: number };
  onAnswer?: (fd: FormData) => PublicDoorPurchaseGetResponse;
  onShipped?: () => PublicDoorPurchaseGetResponse;
}) {
  return vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.includes("/api/remcard")) {
      throw new Error(`unexpected fetch ${url}`);
    }
    const path = url.replace(/^.*\/api\/remcard/, "");
    const method = init?.method ?? "GET";
    if (method === "GET" && path === `/api/public/door-purchases/${TOKEN}`) {
      const res = handlers.get?.() ?? sentPayload();
      if ("status" in res && res.status === 404) {
        return new Response(JSON.stringify({ error: "not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify(res), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (method === "POST" && path === `/api/public/door-purchases/${TOKEN}/answer`) {
      const body = init?.body;
      if (!(body instanceof FormData)) throw new Error("expected FormData");
      const next =
        handlers.onAnswer?.(body) ??
        sentPayload({
          status: "invoiced",
          answer: {
            prices: JSON.parse(String(body.get("prices"))),
            availability: JSON.parse(String(body.get("availability"))),
            term: String(body.get("term")),
          },
          invoice: { name: "inv.pdf" },
        });
      return new Response(JSON.stringify(next), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (method === "POST" && path === `/api/public/door-purchases/${TOKEN}/shipped`) {
      const next = handlers.onShipped?.() ?? sentPayload({ status: "shipped", answer: sentPayload().answer });
      return new Response(JSON.stringify(next), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ error: "unhandled", path, method }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  });
}

describe("door purchase public page Z-6", () => {
  beforeEach(() => {
    localStorage.setItem("remcard-theme", "light");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("unknown link shows error", async () => {
    installPublicFetch({ get: () => ({ status: 404 }) });
    render(<DoorPurchasePublicView token={TOKEN} />);
    expect(await screen.findByTestId("dp-public-error")).toBeTruthy();
    expect(screen.getByTestId("dp-public-error").textContent).toMatch(/недействительна/i);
  });

  it("cancelled request shows message", async () => {
    installPublicFetch({ get: () => sentPayload({ status: "off" }) });
    render(<DoorPurchasePublicView token={TOKEN} />);
    await screen.findByTestId("dp-public-cancelled");
    expect(screen.getByTestId("dp-public-cancelled").textContent).toBe("Заявка отменена");
    expect(screen.queryByTestId("dp-public-form")).toBeNull();
  });

  it("submit answer requires file and sends multipart", async () => {
    const user = userEvent.setup();
    let captured: FormData | null = null;
    installPublicFetch({
      onAnswer: (fd) => {
        captured = fd;
        return sentPayload({
          status: "invoiced",
          answer: {
            prices: { box: 100 },
            availability: { box: "yes", hinge: "no" },
            term: "3 дня",
          },
          invoice: { name: "bill.pdf" },
        });
      },
    });
    render(<DoorPurchasePublicView token={TOKEN} />);
    const form = await screen.findByTestId("dp-public-form");
    expect(within(form).getByTestId("dp-public-submit")).toBeDisabled();

    await user.type(within(form).getByTestId("dp-public-price-box"), "100");
    await user.selectOptions(within(form).getByTestId("dp-public-avail-hinge"), "no");

    const file = new File(["%PDF-1.4"], "bill.pdf", { type: "application/pdf" });
    const fileInput = within(form).getByTestId("dp-public-invoice-input") as HTMLInputElement;
    await user.upload(fileInput, file);

    await waitFor(() => expect(within(form).getByTestId("dp-public-submit")).not.toBeDisabled());
    await user.click(within(form).getByTestId("dp-public-submit"));

    await waitFor(() => expect(screen.getByTestId("dp-public-status")).toBeTruthy());
    expect(screen.getByTestId("dp-public-status").textContent).toBe(
      "Ответ отправлен. Ждём оплату от покупателя.",
    );
    expect(captured).toBeTruthy();
    expect(captured!.get("term")).toBe("");
    expect(captured!.get("invoice")).toBeInstanceOf(File);
    expect(screen.queryByTestId("dp-public-form")).toBeNull();
  });

  it("marks shipped from paid status", async () => {
    const user = userEvent.setup();
    let shipped = false;
    installPublicFetch({
      get: () =>
        sentPayload({
          status: "paid",
          answer: {
            prices: { box: 100 },
            availability: { box: "yes", hinge: "no" },
            term: "3 дня",
          },
          invoice: { name: "bill.pdf" },
        }),
      onShipped: () => {
        shipped = true;
        return sentPayload({
          status: "shipped",
          answer: {
            prices: { box: 100 },
            availability: { box: "yes", hinge: "no" },
            term: "3 дня",
          },
          invoice: { name: "bill.pdf" },
        });
      },
    });
    render(<DoorPurchasePublicView token={TOKEN} />);
    const btn = await screen.findByTestId("dp-public-shipped");
    await user.click(btn);
    await waitFor(() => expect(shipped).toBe(true));
    expect(screen.getByTestId("dp-public-status").textContent).toBe(
      "Отгрузка отмечена. Ждём, когда покупатель получит товар.",
    );
  });

  it("readonly answer shows term line with label", async () => {
    installPublicFetch({
      get: () =>
        sentPayload({
          status: "invoiced",
          answer: {
            prices: { box: 100 },
            availability: { box: "yes", hinge: "no" },
            term: "",
          },
          invoice: { name: "bill.pdf" },
        }),
    });
    render(<DoorPurchasePublicView token={TOKEN} />);
    const line = await screen.findByTestId("dp-public-term-readonly");
    expect(line.textContent).toBe("Срок поставки: не указан");
  });
});