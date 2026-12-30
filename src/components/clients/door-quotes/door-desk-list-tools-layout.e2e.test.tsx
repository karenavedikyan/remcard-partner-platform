/**
 * @vitest-environment jsdom
 * Строка поиска списков калькулятора внутри .door-wizard: одна рамка, 390 / 1386, light/dark.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { chromium, type Browser } from "playwright";
import { ClientsDoorQuotesWorkspace } from "@/components/clients/door-quotes/ClientsDoorQuotesWorkspace";
import { CabinetPresentationProvider } from "@/components/layout/CabinetPresentationContext";
import { cabinetPresentationFixture } from "@/lib/cabinet-presentation/test-fixtures";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import quotesCss from "./door-quotes-desk.module.css";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const e2eItems: OrganizationDoorQuoteListItem[] = [
  {
    id: "jq-tools",
    client: "Дмитрий Орлов",
    phone: "+79990001122",
    title: "Двери и проёмы",
    meta: "3 проёма",
    total: 88525,
    noCalc: false,
    status: "quote",
    orderNo: null,
    createdAt: "2026-12-26T10:00:00.000Z",
    updatedAt: "2026-12-26T10:00:00.000Z",
    docs: { kp: false, buy: false, task: false },
  },
];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("tab=quotes"),
  usePathname: () => "/doors-calculator",
}));

vi.mock("@/lib/organization-door-quotes/api", () => ({
  fetchOrganizationDoorQuotes: vi.fn(async () => ({
    items: e2eItems,
    canManageOrders: true,
  })),
  fetchOrganizationDoorQuotesMine: vi.fn(async () => ({
    items: [],
    canManageOrders: true,
  })),
  postOrganizationDoorQuoteStatus: vi.fn(),
}));

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const MR_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const DOOR_WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

function moduleCssWithHashes(filePath: string, mod: Record<string, string>): string {
  const fileCss = readFileSync(filePath, "utf8");
  const map: Record<string, string> = {};
  for (const match of fileCss.matchAll(/\.([A-Za-z][\w-]*)/g)) {
    const local = match[1]!;
    const hashed = mod[local];
    if (typeof hashed === "string") map[local] = hashed;
  }
  let out = fileCss;
  for (const key of Object.keys(map).sort((a, b) => b.length - a.length)) {
    out = out.replaceAll(`.${key}`, `.${map[key]}`);
  }
  return out;
}

const DESK_CSS = moduleCssWithHashes(
  path.join(process.cwd(), "src/components/clients/door-quotes/door-quotes-desk.module.css"),
  quotesCss as Record<string, string>,
);

const STYLES = [GLOBALS_CSS, MR_CSS, DOOR_WIZARD_CSS, DESK_CSS].join("\n");

function shellHtml(markup: string, theme: "light" | "dark") {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${STYLES}
html,body{margin:0;min-height:100%;background:var(--bg);padding:16px;box-sizing:border-box}
*,*::before,*::after{box-sizing:border-box}
</style></head><body><div class="door-wizard ctx-lk">${markup}</div></body></html>`;
}

describe("door desk list tools inside door-wizard", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  it("search field has one border at 390 and 1386 in light and dark", async () => {
    const presentation = cabinetPresentationFixture({
      partnerType: "STORE",
      storeCategories: ["doors"],
    });

    const { container } = render(
      <CabinetPresentationProvider value={presentation}>
        <ClientsDoorQuotesWorkspace reloadToken={0} />
      </CabinetPresentationProvider>,
    );
    await screen.findByTestId("cd-q", undefined, { timeout: 10_000 });
    const markup = container.innerHTML;

    for (const theme of ["light", "dark"] as const) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
        await page.setContent(shellHtml(markup, theme), { waitUntil: "domcontentloaded" });
        await page.waitForSelector('[data-testid="cd-q"]', { timeout: 10_000 });

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `overflow ${vp.label} ${theme}`).toBeLessThanOrEqual(2);

        const frame = await page.evaluate(() => {
          const input = document.querySelector('[data-testid="cd-q"]') as HTMLInputElement | null;
          const wrap = input?.closest("label");
          if (!input || !wrap) return null;
          const i = getComputedStyle(input);
          const w = getComputedStyle(wrap);
          return {
            inputBorder: i.borderTopWidth,
            inputPadTop: i.paddingTop,
            inputMinH: i.minHeight,
            wrapBorder: w.borderTopWidth,
          };
        });
        expect(frame, vp.label).not.toBeNull();
        expect(frame!.inputBorder, `input border ${vp.label} ${theme}`).toBe("0px");
        expect(frame!.inputPadTop, `input pad ${vp.label} ${theme}`).toBe("0px");
        expect(frame!.inputMinH, `input min-h ${vp.label} ${theme}`).toBe("0px");
        expect(frame!.wrapBorder, `wrap border ${vp.label} ${theme}`).not.toBe("0px");

        const selectBorder = await page.evaluate(() => {
          const sel = document.querySelector('[data-testid="cd-f-per"]') as HTMLSelectElement | null;
          if (!sel) return null;
          return getComputedStyle(sel).borderTopWidth;
        });
        expect(selectBorder, `select ${vp.label} ${theme}`).not.toBe("0px");

        await page.close();
      }
    }
  });
});