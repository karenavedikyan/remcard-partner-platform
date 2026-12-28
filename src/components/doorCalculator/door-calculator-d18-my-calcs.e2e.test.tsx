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
  DOOR_WIZARD_SESSION_KEY,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import { resetDoorQuotesLkPageMemoryForTests } from "@/lib/organization-door-quotes/lk-page-memory";
import { DOOR_QUOTE_ACTIVE_ID_KEY } from "@/lib/organization-door-quotes/quote-id-session";
import {
  doorCalcNavigationSearch,
  fetchDoorQuoteMock,
  fetchDoorQuotesMineMock,
  postDoorQuoteMock,
  probeDoorQuotesMock,
  routerPushMock,
  routerReplaceMock,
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
  { width: 390, height: 844, label: "390" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const CHIP_VIEWPORTS = VIEWPORTS;

const THEMES = ["light", "dark"] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);
const MR_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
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
<style>${GLOBALS_CSS}</style><style>${MR_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

async function gotoStep4(user: ReturnType<typeof userEvent.setup>) {
  writeDoorWizardSession({ ...baseSession(), step: 3 });
  render(<DoorCalculatorLkWizard />);
  await user.click(await screen.findByRole("button", { name: /Рассчитать/i }));
}

async function flushDraftDebounce() {
  await act(async () => {
    vi.advanceTimersByTime(600);
  });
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
    vi.useFakeTimers({ shouldAdvanceTime: true });
    resetDoorQuotesLkPageMemoryForTests();
    doorCalcNavigationSearch.value = "";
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
    vi.useRealTimers();
    cleanup();
  });

  it("draft then «В просчёты» with client uses one id", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await gotoStep4(user);
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());
    await flushDraftDebounce();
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
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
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
    doorCalcNavigationSearch.value = `quote=${draftId}`;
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
    await flushDraftDebounce();
    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalled());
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
    await flushDraftDebounce();
    await waitFor(() => expect(postCalls.filter((b) => b.draft).length).toBe(1));
  });

  it("?new=1 starts fresh on step 1; without param restores session step 4", async () => {
    const quoteId = "dq-saved-session";
    writeDoorWizardSession({
      ...baseSession(),
      openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
      step: 4,
      modelId: "i1",
    });
    sessionStorage.setItem(DOOR_QUOTE_ACTIVE_ID_KEY, quoteId);

    doorCalcNavigationSearch.value = "";
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: /Сколько проёмов/i })).toBeNull();

    cleanup();
    postDoorQuoteMock.mockClear();
    fetchDoorQuoteMock.mockClear();
    routerReplaceMock.mockClear();
    writeDoorWizardSession({
      ...baseSession(),
      openings: [{ ...newOpening(1), w: "900", h: "2100", depth: "250" }],
      step: 4,
      modelId: "i1",
    });
    sessionStorage.setItem(DOOR_QUOTE_ACTIVE_ID_KEY, quoteId);

    doorCalcNavigationSearch.value = "new=1";
    render(<DoorCalculatorLkWizard />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: /Сколько проёмов/i })).toBeInTheDocument(),
    );
    expect(screen.queryByTestId("door-quote-save")).toBeNull();
    expect(screen.queryByDisplayValue("900")).toBeNull();
    expect(screen.queryByDisplayValue("2100")).toBeNull();
    expect(sessionStorage.getItem(DOOR_WIZARD_SESSION_KEY)).toBeNull();
    expect(sessionStorage.getItem(DOOR_QUOTE_ACTIVE_ID_KEY)).toBeNull();
    expect(postDoorQuoteMock).not.toHaveBeenCalled();
    expect(fetchDoorQuoteMock).not.toHaveBeenCalled();
    expect(routerReplaceMock).toHaveBeenCalledWith("/doors-calculator");
  });

  it("tab switch keeps wizard step", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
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
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: /Сколько проёмов/i })).toBeInTheDocument(),
    );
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
    expect(document.querySelector(".or-tabs")).toBeNull();
  });

  it("new quote during in-flight save does not apply stale id", async () => {
    let releaseSave: (() => void) | null = null;
    postDoorQuoteMock.mockImplementation(
      async (body: { id?: string; draft?: boolean; client?: string }) => {
        await new Promise<void>((resolve) => {
          releaseSave = resolve;
        });
        postCalls.push(body);
        return {
          locked: false,
          item: {
            id: "dq-stale-should-not-stick",
            client: body.client ?? "",
            title: "Двери и проёмы",
            meta: "1 проём",
            total: 12000,
            status: "quote",
            orderNo: null,
            createdAt: "2026-12-27T10:00:00.000Z",
            updatedAt: "2026-12-27T10:00:00.000Z",
            state: baseSession(),
          },
        };
      },
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    writeDoorWizardSession({
      ...baseSession(),
      obj: { client: "Иван", phone: "", address: "" },
    });
    sessionStorage.setItem(DOOR_QUOTE_ACTIVE_ID_KEY, "dq-old");
    render(<DoorCalculatorLkWizard />);
    await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());
    await user.click(screen.getByTestId("door-quote-save"));
    expect(releaseSave).toBeTruthy();
    await user.click(screen.getByTestId("door-new-quote"));
    expect(sessionStorage.getItem(DOOR_QUOTE_ACTIVE_ID_KEY)).toBeNull();
    releaseSave!();
    await act(async () => {
      await Promise.resolve();
    });
    expect(sessionStorage.getItem(DOOR_QUOTE_ACTIVE_ID_KEY)).toBeNull();
  });

  it("journal chips match desk chrome in real browser", async () => {
    vi.useRealTimers();
    fetchDoorQuotesMineMock.mockResolvedValue({
      items: [
        {
          id: "jq1",
          client: "Аня",
          title: "Двери и проёмы",
          meta: "1 проём",
          total: 42000,
          status: "client",
          orderNo: null,
          createdAt: "2026-12-27T10:00:00.000Z",
          updatedAt: "2026-12-27T10:00:00.000Z",
        },
        {
          id: "jq2",
          client: "",
          title: "Двери и проёмы",
          meta: "2 проёма",
          total: 88000,
          status: "order",
          orderNo: 12,
          createdAt: "2026-12-26T10:00:00.000Z",
          updatedAt: "2026-12-26T10:00:00.000Z",
        },
      ],
      canManageOrders: true,
    });
    render(<DoorCalculatorLkWizard />);
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("ch-tab-journal"));
    await screen.findByTestId("ch-journal");
    const wizardHtml = document.querySelector("[data-testid=door-calculator-wizard]")?.outerHTML ?? "";
    expect(wizardHtml).toContain("ch-chip");
    expect(wizardHtml).not.toMatch(/door-quotes-desk/);
    const shell = `<div class="door-wizard ctx-lk embedded-in-cabinet">${wizardHtml}</div>`;
    for (const theme of THEMES) {
      for (const vp of CHIP_VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
        await page.setContent(pageHtml(shell, theme), { waitUntil: "domcontentloaded" });
        const offChip = page.locator('[data-testid="ch-j-filter-quote"]');
        await offChip.waitFor({ state: "visible" });
        const offStyle = await offChip.evaluate((el) => {
          const s = getComputedStyle(el);
          return {
            borderTopWidth: s.borderTopWidth,
            borderStyle: s.borderTopStyle,
            paddingLeft: s.paddingLeft,
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
          };
        });
        expect(offStyle.borderTopWidth, `${vp.label} ${theme}`).toBe("1px");
        expect(offStyle.borderStyle, `${vp.label} ${theme}`).not.toBe("none");
        expect(Number.parseFloat(offStyle.paddingLeft), `${vp.label} ${theme}`).toBeGreaterThan(0);
        expect(offStyle.fontSize, `${vp.label} ${theme}`).toBe("14px");
        expect(offStyle.fontWeight, `${vp.label} ${theme}`).toBe("700");
        const rowSide = page.locator(".ch-row").first().locator(".ch-row__side");
        const sideFlex = await rowSide.evaluate((el) => getComputedStyle(el).flexDirection);
        if (vp.width >= 1386) {
          expect(sideFlex, `${vp.label} ${theme}`).toBe("row");
        } else {
          expect(sideFlex, `${vp.label} ${theme}`).toBe("column");
        }
        await page.locator('[data-testid="ch-j-filter-draft"]').click();
        const onChip = page.locator(".ch-chip.is-on").first();
        const onBg = await onChip.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(onBg, `${vp.label} ${theme} on`).not.toBe("rgba(0, 0, 0, 0)");
        await page.close();
      }
    }
  });

  it("layout snapshots empty journal", async () => {
    render(<DoorCalculatorLkWizard />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(await screen.findByTestId("ch-tab-journal"));
    await screen.findByTestId("ch-j-empty");
    const html =
      document.querySelector("[data-testid=door-calculator-wizard]")?.outerHTML ?? "";
    const snapViewports = [
      { width: 360, height: 800, label: "360" },
      ...CHIP_VIEWPORTS,
    ] as const;
    for (const vp of snapViewports) {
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