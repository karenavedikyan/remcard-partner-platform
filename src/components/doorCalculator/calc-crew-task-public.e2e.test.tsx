/**
 * @vitest-environment jsdom
 * ЗМ-3: публичная страница /doors-task/{token}.
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicCalcCrewTaskGetResponse } from "@/lib/organization-calc-crew-tasks/types";
import { DoorCalcCrewTaskPublicView } from "./DoorCalcCrewTaskPublicView";

const TOKEN = "e2e-crew-task-public";

function taskPayload(
  overrides?: Partial<PublicCalcCrewTaskGetResponse>,
): PublicCalcCrewTaskGetResponse {
  return {
    title: "Установка дверей",
    executor: "Монтаж-Юг",
    context: "ул. Красная, 12",
    works: [{ name: "Установка двери", qty: 2, unit: "шт", price: 2500 }],
    total: 5000,
    from: "ООО Тест",
    ...overrides,
  };
}

function installPublicFetch(handlers: {
  get?: () => PublicCalcCrewTaskGetResponse | { status: number };
}) {
  return vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.includes("/api/remcard")) {
      throw new Error(`unexpected fetch ${url}`);
    }
    const path = url.replace(/^.*\/api\/remcard/, "");
    const method = init?.method ?? "GET";
    if (method === "GET" && path === `/api/public/calc-crew-tasks/${TOKEN}`) {
      const res = handlers.get?.() ?? taskPayload();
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
    return new Response(JSON.stringify({ error: "unhandled", path, method }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  });
}

describe("calc crew task public page ZM-3", () => {
  beforeEach(() => {
    localStorage.setItem("remcard-theme", "light");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("opens task by token and shows a clear message for 404", async () => {
    installPublicFetch({});
    render(<DoorCalcCrewTaskPublicView token={TOKEN} />);
    await waitFor(() => {
      expect(screen.getByTestId("door-crew-task-doc")).toBeTruthy();
    });
    expect(screen.getByTestId("door-crew-task-to").textContent).toBe("Монтаж-Юг");
    expect(screen.getByTestId("door-crew-task-lines")).toBeTruthy();

    cleanup();
    vi.restoreAllMocks();

    installPublicFetch({ get: () => ({ status: 404 }) });
    render(<DoorCalcCrewTaskPublicView token={TOKEN} />);
    expect(await screen.findByTestId("dct-public-error")).toBeTruthy();
    expect(screen.getByTestId("dct-public-error").textContent).toMatch(/недействительна/i);
  });
});