/**
 * @vitest-environment jsdom
 * Д-18: черновик и «Мои расчёты» · Playwright 360/390/1386, light/dark.
 */
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { chromium, type Browser } from "playwright";
import { createElement, type ReactNode } from "react";
import { newOpening } from "@/lib/doorCalculator/calc";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { DOOR_QUOTE_ACTIVE_ID_KEY } from "@/lib/organization-door-quotes/quote-id-session";
import {
  fetchDoorQuoteMock,
  fetchDoorQuotesMineMock,
  postDoorQuoteMock,
  probeDoorQuotesMock,
  routerPushMock,
} from "./door-calculator-vitest-mocks";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    onClick?: (e: { preventDefault: () => void }) => void;
    [key: string]: unknown;
  }) =>
    createElement(
      "a",
      {
        href,
        onClick: (e: { preventDefault: () => void }) => onClick?.(e),
        ...rest,
      },
      children,
    ),
}));

let mockSearch = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock, replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(mockSearch),
  usePathname: () => "/doors-calculator",
}));

vi.mock("./usePartnerDoorCatalogModels", () => ({
  usePartnerDoorCatalogModels: () => ({
    models: [
      {
        id: "i1",
        name: "Скандинавия",
        maker: "Тандор",
        price: 9800,
        blades: [{ w: 800, from: 851, to: 940 }],
        section: "inter",
      },
    ],
    status: "ready" as const,
    errorMessage: undefined,
    reload: vi.fn(),
  }),
}));

vi.mock("./usePartnerDoorAccessories", () => ({
  usePartnerDoorAccessories: () => ({
    items: [],
    status: "ready" as const,
    errorMessage: undefined,
    reload: vi.fn(),
  }),
}));

vi.mock("./usePartnerDoorRates", () => ({
  usePartnerDoorRates: () => ({
    items: [],
    status: "ready" as const,
    canEdit: false,
    errorMessage: undefined,
    reload: vi.fn(),
  }),
}));

import { DoorCalculatorLkWizard } from "./DoorCalculatorLkWizard";

const VIEWPORTS = [
  { width: 360, height: 800, label: "360" },
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const DESK_CSS = readFileSync(
  path.join(process.cwd(), "src/components/clients/door-quotes/door-quotes-desk.module.css"),
  "utf8",
);

const prices = {
  blade: 9800,
  box: 1200,
  d100: 890,
  nal: 580,
  hinge: 210,
  handle: 1500,
  lock: 900,
  coupe: 3500,
};

function baseSession(overrides: Partial<DoorWizardSessionPayload> = {}): DoorWizardSessionPayload {
  return {
    v: 1,
    openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
    step: 4,
    cur: 0,
    modelId: "i1",
    manual: { on: false, name: "", maker: "" },
    prices,
    pricesFor: "i1",
    disc: "",
    share: true,
    obj: { client: "", phone: "", address: "" },
    variants: [],
    vi: 0,
    calcMode: "doors_only",
    ...overrides,
  };
}

function pageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style><style>${DESK_CSS}</style></head>
<body>${inner}</body></html>`;
}

async function gotoStep4(user: ReturnType<typeof userEvent.setup>) {
  writeDoorWizardSession({ ...baseSession(), step: 3 });
  render(<DoorCalculatorLkWizard />);
  await user.click(await screen.findByRole("button", { name: /Рассчитать/i }));
}

describe("door calculator D-18 my calcs", () => {
  let browser: Browser;
  const artifactDir = mkdtempSync(path.join(os.tmpdir(), "door-calc-d18-snap-"));
  mkdirSync(artifactDir, { recursive: true });
  let postCalls: Array<{ id?: string; draft?: boolean; client?: string; sent?: boolean }> = [];
  let draftId = "dq-draft-1";

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    mockSearch = "";
    postCalls = [];
    draftId = "dq-draft-1";
    clearDoorWizardSession();
    sessionStorage.clear();
    probeDoorQuotesMock.mockClear();
    postDoorQuoteMock.mockClear();
    fetchDoorQuoteMock.mockClear();
    fetchDoorQuotesMineMock.mockClear();
    probeDoorQuotesMock.mockResolvedValue("allowed");
    fetchDoorQuotesMineMock.mockResolvedValue({
      items: [],
      canManageOrders: true,
    });
    postDoorQuoteMock.mockImplementation(
      async (body: { id?: string; draft?: boolean; sent?: boolean; client?: string }) => {
        postCalls.push(body);
        const id = body.id ?? (body.draft ? draftId : "dq-quote-new");
        if (body.draft && !body.id) draftId = id;
        return {
          locked: false,
          item: {
            id,
            client: body.client ?? "",
            title: "Двери и проёмы",
            meta: "1 проём",
            total: 12000,
            status: body.draft ? "draft" : body.sent ? "client" : "quote",
            orderNo: null,
            createdAt: "2026-12-27T10:00:00.000Z",
            updatedAt: "2026-12-27T10:00:00.000Z",
            state: baseSession(),
          },
        };
      },
    );
    fetchDoorQuoteMock.mockImplementation(async (id: string) => ({
      item: {
        id,
        client: id === draftId ? "" : "Клиент",
        title: "Двери и проёмы",
        meta: "1 проём",
        total: 12000,
        status: id === draftId ? "draft" : "quote",
        orderNo: null,
        createdAt: "2026-12-27T10:00:00.000Z",
        updatedAt: "2026-12-27T10:00:00.000Z",
        state: baseSession(),
      },
    }));
    routerPushMock.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("draft then «В просчёты» with client uses one id", async () => {
    const user = userEvent.setup();
    await gotoStep4(user);
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());
    await waitFor(() => expect(postCalls.some((b) => b.draft === true)).toBe(true));
    const createdId = draftId;
    postCalls.length = 0;
    await user.click(screen.getByTestId("door-quote-save"));
    const dialogInput = document.querySelector<HTMLInputElement>('[data-ch-field="who"]')!;
    await user.type(dialogInput, "Мария");
    await user.click(screen.getByTestId("ch-quote-ok"));
    await waitFor(() => expect(postCalls.length).toBe(1));
    expect(postCalls[0]?.id).toBe(createdId);
    expect(postCalls[0]?.draft).toBeFalsy();
  });

  it("queued save after in-flight draft keeps one id", async () => {
    let releaseDraft: (() => void) | null = null;
    postDoorQuoteMock.mockImplementation(
      async (body: { id?: string; draft?: boolean; sent?: boolean; client?: string }) => {
        if (body.draft && !body.id) {
          await new Promise<void>((resolve) => {
            releaseDraft = resolve;
          });
        }
        postCalls.push(body);
        const id = body.id ?? draftId;
        return {
          locked: false,
          item: {
            id,
            client: body.client ?? "",
            title: "Двери и проёмы",
            meta: "1 проём",
            total: 12000,
            status: body.draft ? "draft" : body.sent ? "client" : "quote",
            orderNo: null,
            createdAt: "2026-12-27T10:00:00.000Z",
            updatedAt: "2026-12-27T10:00:00.000Z",
            state: baseSession(),
          },
        };
      },
    );
    const user = userEvent.setup();
    writeDoorWizardSession({
      ...baseSession(),
      step: 3,
      obj: { client: "Иван", phone: "", address: "" },
    });
    render(<DoorCalculatorLkWizard />);
    await user.click(await screen.findByRole("button", { name: /Рассчитать/i }));
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());
    await waitFor(() => expect(releaseDraft).toBeTruthy());
    await user.click(screen.getByTestId("door-quote-save"));
    releaseDraft!();
    await waitFor(() => expect(postCalls.length).toBeGreaterThanOrEqual(2));
    const promo = postCalls.find((b) => !b.draft);
    expect(promo?.id).toBe(draftId);
    expect(postCalls.filter((b) => b.draft).length).toBe(1);
  });

  it("updates draft when client changes without total change", async () => {
    mockSearch = `quote=${draftId}`;
    sessionStorage.setItem(DOOR_QUOTE_ACTIVE_ID_KEY, draftId);
    writeDoorWizardSession(baseSession());
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(fetchDoorQuoteMock).toHaveBeenCalledWith(draftId));
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());
    expect(screen.queryByTestId("door-quote-load-error")).toBeNull();
    postCalls.length = 0;
    const details = screen.getByText("Данные заказчика").closest("details") as HTMLDetailsElement;
    details.open = true;
    const nameInput = within(details).getByLabelText("Заказчик");
    await act(async () => {
      fireEvent.change(nameInput, { target: { value: "Олег" } });
    });
    await waitFor(
      () => expect(postDoorQuoteMock).toHaveBeenCalled(),
      { timeout: 5000 },
    );
    const lastDraft = [...postCalls].reverse().find((b) => b.draft);
    expect(lastDraft?.id).toBe(draftId);
    expect(lastDraft?.client).toBe("Олег");
  });

  it("reload on step 4 creates draft", async () => {
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      { type: "reload" } as PerformanceNavigationTiming,
    ]);
    writeDoorWizardSession(baseSession());
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(postCalls.filter((b) => b.draft).length).toBe(1));
  });

  it("tab switch keeps wizard step", async () => {
    const user = userEvent.setup();
    writeDoorWizardSession({ ...baseSession(), step: 1 });
    fetchDoorQuotesMineMock.mockResolvedValue({
      items: [
        {
          id: "dq1",
          client: "",
          title: "Двери и проёмы",
          meta: "1 проём",
          total: 1,
          status: "draft",
          orderNo: null,
          createdAt: "2026-12-27T10:00:00.000Z",
          updatedAt: "2026-12-27T10:00:00.000Z",
        },
      ],
      canManageOrders: true,
    });
    render(<DoorCalculatorLkWizard />);
    expect(screen.getByRole("heading", { name: /Сколько проёмов/i })).toBeInTheDocument();
    await user.click(await screen.findByTestId("ch-tab-journal"));
    await screen.findByTestId("ch-journal");
    await user.click(screen.getByTestId("ch-tab-calc"));
    expect(screen.getByRole("heading", { name: /Сколько проёмов/i })).toBeInTheDocument();
  });

  it("hides tabs without quotes permission", async () => {
    probeDoorQuotesMock.mockResolvedValue("forbidden");
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.queryByTestId("ch-tab-journal")).toBeNull());
    expect(screen.getByTestId("door-calculator-wizard")).toBeInTheDocument();
    expect(document.querySelector(".door-calc-tabs")).toBeNull();
  });

  it("layout snapshots empty journal", async () => {
    render(<DoorCalculatorLkWizard />);
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("ch-tab-journal"));
    await screen.findByTestId("ch-j-empty");
    const html =
      document.querySelector("[data-testid=door-calculator-wizard]")?.outerHTML ?? "";
    for (const vp of VIEWPORTS) {
      for (const theme of THEMES) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        await page.setContent(pageHtml(html, theme));
        await page.screenshot({
          path: path.join(artifactDir, `d18-${vp.label}-${theme}.png`),
          fullPage: true,
        });
        await page.close();
      }
    }
  });
});