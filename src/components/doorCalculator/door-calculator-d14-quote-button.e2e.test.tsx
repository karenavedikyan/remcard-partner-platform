/**
 * @vitest-environment jsdom
 * Д-14: «В просчёты» на шаге результата · Playwright 390/1386, light/dark.
 */
import "./door-calculator-vitest-mocks";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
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
import type { DoorCatalogModel } from "@/lib/doorCalculator";
import { newOpening } from "@/lib/doorCalculator/calc";
import { buildOfferPayload } from "@/lib/doorCalculator/offer";
import {
  clearDoorWizardSession,
  writeDoorWizardSession,
  type DoorWizardSessionPayload,
} from "@/lib/doorCalculator/wizardSession";
import {
  DOOR_QUOTE_ACTIVE_ID_KEY,
  writeDoorQuoteActiveId,
  writeDoorQuoteBoundClient,
} from "@/lib/organization-door-quotes/quote-id-session";
import {
  DOOR_QUOTE_LOAD_ERROR_MESSAGE,
  DOOR_QUOTE_SAVE_ERROR_MESSAGE,
} from "@/lib/organization-door-quotes/copy";
import {
  fetchDoorQuoteMock,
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

import { DoorCalculatorWizard } from "./DoorCalculatorWizard";

const BAR_LAYOUT_VIEWPORTS = [
  { width: 360, height: 800, label: "360" },
  { width: 390, height: 844, label: "390" },
  { width: 768, height: 900, label: "768" },
  { width: 1386, height: 719, label: "1386" },
] as const;

const DIALOG_VIEWPORTS = [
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

const model: DoorCatalogModel = {
  id: "i1",
  name: "Скандинавия",
  maker: "Тандор",
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: "inter",
};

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

function baseSession(obj: DoorWizardSessionPayload["obj"]): DoorWizardSessionPayload {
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
    obj,
    variants: [],
    vi: 0,
    calcMode: "doors_only",
  };
}

async function mountStep4(
  obj: DoorWizardSessionPayload["obj"],
  quoteSession?: { id: string; boundClient: string },
) {
  clearDoorWizardSession();
  sessionStorage.clear();
  writeDoorWizardSession(baseSession(obj));
  if (quoteSession) {
    writeDoorQuoteActiveId(quoteSession.id);
    writeDoorQuoteBoundClient(quoteSession.boundClient);
  }
  render(
    <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />,
  );
  await waitFor(() => expect(screen.getByTestId("door-quote-save")).toBeTruthy());
}

function pageHtml(inner: string, theme: "light" | "dark"): string {
  const themeAttr = theme === "dark" ? ' data-theme="dark"' : "";
  return `<!DOCTYPE html><html lang="ru"${themeAttr}><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${WIZARD_CSS}</style></head>
<body>${inner}</body></html>`;
}

describe("door calculator D-14 quote button", () => {
  let browser: Browser;
  const artifactDir = mkdtempSync(path.join(os.tmpdir(), "door-calc-d14-snap-"));
  mkdirSync(artifactDir, { recursive: true });

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  beforeEach(() => {
    probeDoorQuotesMock.mockResolvedValue("allowed");
    postDoorQuoteMock.mockImplementation(async (body: { id?: string; sent?: boolean; client?: string }) => ({
      locked: false,
      item: {
        id: body.id ?? "dq-new",
        client: body.client ?? "",
        title: "Двери и проёмы",
        meta: "1 проём",
        total: 10000,
        status: body.sent ? "client" : "quote",
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    }));
  });

  afterEach(() => {
    cleanup();
    clearDoorWizardSession();
    routerPushMock.mockClear();
    routerReplaceMock.mockClear();
    postDoorQuoteMock.mockClear();
    probeDoorQuotesMock.mockClear();
    fetchDoorQuoteMock.mockClear();
  });

  it("saves immediately when client is set", async () => {
    const user = userEvent.setup();
    await mountStep4({ client: "Анна", phone: "", address: "" });
    await user.click(screen.getByTestId("door-quote-save"));
    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalledTimes(1));
    expect(postDoorQuoteMock.mock.calls[0]?.[0]?.sent).toBe(false);
    expect(postDoorQuoteMock.mock.calls[0]?.[0]?.client).toBe("Анна");
    expect(routerPushMock).toHaveBeenCalledWith("/clients?tab=quotes");
  });

  it("opens dialog without client and saves on confirm", async () => {
    const user = userEvent.setup();
    await mountStep4({ client: "", phone: "", address: "" });
    await user.click(screen.getByTestId("door-quote-save"));
    expect(screen.getByTestId("ch-dialog-quote")).toBeTruthy();
    const input = document.querySelector<HTMLInputElement>('[data-ch-field="who"]');
    expect(input).toBeTruthy();
    await user.type(input!, "Пётр");
    await user.click(screen.getByTestId("ch-quote-ok"));
    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalledTimes(1));
    expect(postDoorQuoteMock.mock.calls[0]?.[0]?.client).toBe("Пётр");
  });

  it("updates the same record on repeat save", async () => {
    const user = userEvent.setup();
    await mountStep4(
      { client: "Анна", phone: "", address: "" },
      { id: "dq-existing", boundClient: "Анна" },
    );
    await user.click(screen.getByTestId("door-quote-save"));
    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalledTimes(1));
    expect(postDoorQuoteMock.mock.calls[0]?.[0]?.id).toBe("dq-existing");
    postDoorQuoteMock.mockClear();
    await user.click(screen.getByTestId("door-quote-save"));
    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalledTimes(1));
    expect(postDoorQuoteMock.mock.calls[0]?.[0]?.id).toBe("dq-existing");
  });

  it("creates a new record when client changed on saved quote", async () => {
    const user = userEvent.setup();
    await mountStep4(
      { client: "Борис", phone: "", address: "" },
      { id: "dq-existing", boundClient: "Анна" },
    );
    await user.click(screen.getByTestId("door-quote-save"));
    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalledTimes(1));
    expect(postDoorQuoteMock.mock.calls[0]?.[0]?.id).toBeUndefined();
  });

  it("shows save error in dialog and keeps client input", async () => {
    postDoorQuoteMock.mockRejectedValueOnce(new Error("fail"));
    const user = userEvent.setup();
    await mountStep4({ client: "", phone: "", address: "" });
    await user.click(screen.getByTestId("door-quote-save"));
    const input = document.querySelector<HTMLInputElement>('[data-ch-field="who"]')!;
    await user.type(input, "Пётр");
    await user.click(screen.getByTestId("ch-quote-ok"));
    const dialogErr = await screen.findByTestId("door-quote-dialog-error");
    expect(dialogErr.textContent).toContain(DOOR_QUOTE_SAVE_ERROR_MESSAGE);
    expect(input.value).toBe("Пётр");
    expect(routerPushMock).not.toHaveBeenCalled();
  });

  it("shows save error above bar when client is known", async () => {
    postDoorQuoteMock.mockRejectedValueOnce(new Error("fail"));
    const user = userEvent.setup();
    await mountStep4({ client: "Анна", phone: "", address: "" });
    await user.click(screen.getByTestId("door-quote-save"));
    const barErr = await screen.findByTestId("door-quote-bar-error");
    expect(barErr.textContent).toContain(DOOR_QUOTE_SAVE_ERROR_MESSAGE);
    expect(routerPushMock).not.toHaveBeenCalled();
  });

  it("диалог «Клиенту» сохраняет расчёт sent=true без навигации при копировании ссылки", async () => {
    const user = userEvent.setup();
    await mountStep4({ client: "Анна", phone: "", address: "" });
    await user.click(screen.getByTestId("ch-client"));
    const dialog = await screen.findByTestId("door-client-offer-dialog");
    await user.click(within(dialog).getByTestId("ch-client-ok"));
    await waitFor(() => expect(postDoorQuoteMock).toHaveBeenCalled());
    expect(postDoorQuoteMock.mock.calls.some((c) => c[0]?.sent === true)).toBe(true);
    expect(routerPushMock).not.toHaveBeenCalled();
  });

  it("loads quote by id with matching total", async () => {
    const openings = baseSession({ client: "X", phone: "", address: "" }).openings;
    const session = baseSession({ client: "X", phone: "", address: "" });
    const payload = buildOfferPayload(
      openings,
      model,
      prices,
      "",
      true,
      session.obj,
      {},
      false,
    );
    const total = Math.round(payload.grandTotal ?? 0);
    fetchDoorQuoteMock.mockResolvedValueOnce({
      item: {
        id: "dq-load",
        client: "X",
        title: "Двери и проёмы",
        meta: "1 проём",
        total,
        status: "quote",
        orderNo: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        state: session as unknown as Record<string, unknown>,
      },
    });

    clearDoorWizardSession();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: "ready" }}
        initialQuoteId="dq-load"
      />,
    );
    await waitFor(() => expect(fetchDoorQuoteMock).toHaveBeenCalledWith("dq-load"));
    await waitFor(() => expect(document.querySelector(".sumc__total")).toBeTruthy());
    const screenTotal = Number(
      (document.querySelector(".sumc__total")?.textContent ?? "").replace(/[^\d]/g, ""),
    );
    expect(screenTotal).toBe(total);
    expect(screen.getByTestId("door-new-quote")).toBeTruthy();
  });

  it("shows load error when quote id fails", async () => {
    fetchDoorQuoteMock.mockRejectedValueOnce(new Error("fail"));
    clearDoorWizardSession();
    render(
      <DoorCalculatorWizard
        context="lk"
        catalog={[model]}
        catalogLoad={{ status: "ready" }}
        initialQuoteId="dq-bad"
      />,
    );
    const loadErr = await screen.findByTestId("door-quote-load-error");
    expect(loadErr.textContent).toContain(DOOR_QUOTE_LOAD_ERROR_MESSAGE);
  });

  it("clears quote id when wizard session is cleared", () => {
    writeDoorQuoteActiveId("dq-x");
    clearDoorWizardSession();
    expect(sessionStorage.getItem(DOOR_QUOTE_ACTIVE_ID_KEY)).toBeNull();
  });

  it("hides quote button when probe is forbidden", async () => {
    probeDoorQuotesMock.mockResolvedValueOnce("forbidden");
    clearDoorWizardSession();
    writeDoorWizardSession(baseSession({ client: "A", phone: "", address: "" }));
    render(
      <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: "ready" }} />,
    );
    await waitFor(() => expect(screen.queryByTestId("door-quote-save")).toBeNull());
    expect(screen.getByTestId("ch-client")).toBeTruthy();
  });

  for (const theme of THEMES) {
    for (const vp of BAR_LAYOUT_VIEWPORTS) {
      it(`layout quote bar ${vp.label}px ${theme}`, async () => {
        await mountStep4({ client: "Клиент", phone: "", address: "" });
        const root = document.querySelector('[data-testid="door-calculator-wizard"]');
        if (!root) throw new Error("wizard missing");
        const file = path.join(artifactDir, `d14-bar-${vp.label}-${theme}.html`);
        const barMarkup = document.getElementById("bar")?.innerHTML ?? "";
        writeFileSync(
          file,
          pageHtml(
            `<div class="door-wizard ctx-lk embedded-in-cabinet"><div id="bar">${barMarkup}</div></div>`,
            theme,
          ),
        );

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("door-bar-quad").count()).toBe(1);
        expect(await page.getByTestId("door-quote-save").count()).toBe(1);
        const clientBtn = page.getByTestId("ch-client");
        expect(await clientBtn.count()).toBe(1);
        expect(await clientBtn.innerText()).toMatch(/Клиенту/);
        expect(await page.getByTestId("ch-peer").count()).toBe(1);
        expect(await page.getByTestId("ch-peer").innerText()).toMatch(/Коллеге/);
        expect(await page.getByTestId("door-quote-save").innerText()).toMatch(/В просчёты/);

        const barIn = page.locator(".bar__in--quad");
        const barInWidth = await barIn.evaluate((el) => el.getBoundingClientRect().width);
        if (vp.width >= 768) {
          expect(barInWidth).toBeLessThanOrEqual(560 + 2);
          expect(await page.locator(".bar__back").innerText()).toMatch(/Назад/);
        }

        const bar = page.locator("#bar");
        const barBox = await bar.boundingBox();
        expect(barBox?.width ?? 0).toBeLessThanOrEqual(vp.width + 2);
        const barRight = (barBox?.x ?? 0) + (barBox?.width ?? 0);
        expect(barRight).toBeLessThanOrEqual(vp.width + 2);

        const buttons = page.locator("#bar .bar__in--quad .btn");
        const n = await buttons.count();
        expect(n).toBe(4);
        for (let i = 0; i < n; i++) {
          const btn = buttons.nth(i);
          const fit = await btn.evaluate((el) => ({
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
            right: el.getBoundingClientRect().right,
          }));
          expect(fit.scrollWidth, `button ${i} overflow`).toBeLessThanOrEqual(fit.clientWidth + 1);
          expect(fit.right).toBeLessThanOrEqual(vp.width + 2);
        }

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(2);
        await page.close();
      });
    }
    for (const vp of DIALOG_VIEWPORTS) {
      it(`layout quote dialog ${vp.label}px ${theme}`, async () => {
        const user = userEvent.setup();
        await mountStep4({ client: "", phone: "", address: "" });
        await user.click(screen.getByTestId("door-quote-save"));
        const dialog = screen.getByTestId("ch-dialog-quote");
        const file = path.join(artifactDir, `d14-dialog-${vp.label}-${theme}.html`);
        writeFileSync(file, pageHtml(dialog.outerHTML, theme));

        const page = await browser.newPage();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`file://${file}`);
        expect(await page.getByTestId("ch-quote-ok").count()).toBe(1);
        await page.close();
      });
    }
  }
});