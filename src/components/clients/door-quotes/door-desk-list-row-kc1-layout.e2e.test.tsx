/**
 * @vitest-environment jsdom
 * kc1: строки списков калькулятора — 390 / 1386, light/dark, рядом с эталоном calc-hub.
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { ReactElement, ReactNode } from "react";
import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { DealActionButton, DoorQuoteDealRow } from "@/components/clients/door-quotes/DoorQuoteDealRow";
import { DoorPurchaseDeskRow } from "@/components/clients/door-quotes/DoorPurchaseDeskRow";
import { DoorCrewTaskDeskRow } from "@/components/clients/door-quotes/DoorCrewTaskDeskRow";
import { DoorDeskSelectableRow } from "@/components/clients/door-quotes/DoorDeskSelectableRow";
import { calcCrewTaskDeskRowActions } from "@/lib/organization-calc-crew-tasks/desk-actions";
import { doorPurchaseDeskRowActions } from "@/lib/organization-door-purchases/desk-actions";
import type { OrganizationCalcCrewTaskListItem } from "@/lib/organization-calc-crew-tasks/types";
import type { OrganizationDoorPurchaseListItem } from "@/lib/organization-door-purchases/types";
import type { OrganizationDoorQuoteListItem } from "@/lib/organization-door-quotes/types";
import buttonCss from "@/components/ui/Button.module.css";
import quotesCss from "./door-quotes-desk.module.css";

const VIEWPORTS = [
  { width: 390, height: 860, label: "390" },
  { width: 1386, height: 900, label: "1386" },
] as const;

const THEMES = ["light", "dark"] as const;

const ARTIFACT_DIR = path.join(tmpdir(), "door-desk-kc1-rows");

const quoteAccent: OrganizationDoorQuoteListItem = {
  id: "jq-kc1",
  client: "Игорь Савченко",
  title: "Двери и проёмы",
  meta: "3 проёма",
  total: 88525,
  status: "client",
  orderNo: null,
  createdAt: "2026-12-29T10:00:00.000Z",
  updatedAt: "2026-12-29T10:00:00.000Z",
  docs: { kp: true, buy: false, task: false },
};

const orderGood: OrganizationDoorQuoteListItem = {
  id: "jo-kc1",
  client: "Тимур Асланов",
  title: "Двери и проёмы",
  meta: "2 проёма",
  total: 54900,
  status: "order",
  orderNo: 49,
  createdAt: "2026-12-30T08:05:00.000Z",
  updatedAt: "2026-12-30T08:05:00.000Z",
  docs: { kp: true, buy: false, task: false },
};

const purchaseAccent: OrganizationDoorPurchaseListItem = {
  id: "b-kc1",
  quoteId: "jq-kc1",
  quoteIds: ["jq-kc1"],
  orderNo: null,
  client: "Игорь Савченко",
  seller: "Двери Юг",
  status: "invoiced",
  title: "Двери и проёмы",
  lines: [],
  total: 41200,
  date: "вчера",
  token: null,
  answer: null,
  invoice: null,
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
};

const taskAccent: OrganizationCalcCrewTaskListItem = {
  id: "t-kc1",
  quoteId: "jo-kc1",
  orderNo: 49,
  executor: "",
  title: "Двери и проёмы",
  client: "Тимур Асланов",
  place: "2 проёма",
  context: "Монтаж",
  works: [{ name: "Установка полотна", qty: 2, unit: "шт", price: 3500 }],
  total: 7000,
  status: "new",
  archivedAt: null,
  deletedAt: null,
  purgeAt: null,
  daysLeft: null,
  token: null,
  createdAt: "2026-12-30T08:05:00.000Z",
  updatedAt: "2026-12-30T08:05:00.000Z",
};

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

function refCss(rel: string): string {
  return execSync(`git show origin/reference/prototype-2026-12-29-door-calc:${rel}`, {
    encoding: "utf8",
    cwd: process.cwd(),
  });
}

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const MR_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const DOOR_WIZARD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/doorCalculator/door-wizard.css"),
  "utf8",
);

const BUTTON_CSS = moduleCssWithHashes(
  path.join(process.cwd(), "src/components/ui/Button.module.css"),
  buttonCss as Record<string, string>,
);

const DESK_CSS = moduleCssWithHashes(
  path.join(process.cwd(), "src/components/clients/door-quotes/door-quotes-desk.module.css"),
  quotesCss as Record<string, string>,
);

const IMPL_STYLES = [GLOBALS_CSS, MR_CSS, DOOR_WIZARD_CSS, BUTTON_CSS, DESK_CSS].join("\n");
const REF_STYLES = [refCss("partner/roles.css"), refCss("partner/calc-hub.css")].join("\n");

function pageHtml(body: string, theme: "light" | "dark", styles: string) {
  return `<!doctype html><html lang="ru" data-theme="${theme}"><head><meta charset="utf-8"><style>
${styles}
html,body{margin:0;min-height:100%;background:var(--bg);padding:12px;box-sizing:border-box}
*,*::before,*::after{box-sizing:border-box}
.kc1-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;max-width:100%}
.kc1-split h3{margin:0 0 8px;font:700 12px/1.3 system-ui;color:var(--muted)}
@media(max-width:900px){.kc1-split{grid-template-columns:1fr}}
</style></head><body>${body}</body></html>`;
}

function referenceRow(kind: "quotes" | "orders" | "buys" | "tasks") {
  const rows: Record<typeof kind, string> = {
    quotes: `<div class="cd-row ch-deal" data-kind="quotes"><label class="cd-check"><input type="checkbox" aria-label="Выбрать"></label>
      <button type="button" class="ch-row ch-deal-main"><span class="ch-row-main"><strong>Игорь Савченко</strong><small>Двери и проёмы · 3 проёма · вчера</small></span><span class="ch-row-side"><b>88 525 ₽</b><span class="pill accent">Клиент думает</span></span></button>
      <div class="ch-deal-acts"><button type="button" class="btn">В заказ</button><button type="button" class="btn">Отказ</button></div></div>`,
    orders: `<div class="cd-row ch-deal" data-kind="orders"><label class="cd-check"><input type="checkbox" aria-label="Выбрать"></label>
      <button type="button" class="ch-row ch-deal-main"><span class="ch-row-main"><strong>№ 49 · Тимур Асланов</strong><small>Двери и проёмы · 2 проёма · сегодня</small></span><span class="ch-row-side"><b>54 900 ₽</b><span class="pill good">В работе</span></span></button>
      <div class="ch-deal-acts"><button type="button" class="btn">Выполнен</button></div></div>`,
    buys: `<div class="cd-row ch-deal" data-kind="buys"><label class="cd-check"><input type="checkbox" aria-label="Выбрать"></label>
      <button type="button" class="ch-row ch-deal-main"><span class="ch-row-main"><strong>Двери Юг</strong><small>Двери и проёмы · вчера</small></span><span class="ch-row-side"><b>41 200 ₽</b><span class="pill accent">Счёт выставлен</span></span></button>
      <div class="ch-deal-acts"><button type="button" class="btn primary">Оплачена</button><button type="button" class="btn">Отменить</button></div></div>`,
    tasks: `<div class="cd-row ch-deal" data-kind="tasks"><label class="cd-check"><input type="checkbox" aria-label="Выбрать"></label>
      <button type="button" class="ch-row ch-deal-main"><span class="ch-row-main"><strong>Исполнитель не назначен</strong><small>Двери и проёмы · работ: 1 · сегодня</small></span><span class="ch-row-side"><b>7 000 ₽</b><span class="pill accent">Не назначено</span></span></button>
      <div class="ch-deal-acts"><button type="button" class="btn primary">Назначить</button></div></div>`,
  };
  return `<section class="panel ch-list ch-deals">${rows[kind]}</section>`;
}

function workspaceRowActions(kind: "quotes" | "orders" | "buys" | "tasks"): ReactNode {
  const noop = () => {};
  switch (kind) {
    case "quotes":
      return (
        <>
          <DealActionButton
            testId="ch-q-order-kc1"
            label="В заказ"
            variant="primary"
            onClick={noop}
          />
          <DealActionButton testId="ch-q-lost-kc1" label="Отказ" onClick={noop} />
        </>
      );
    case "orders":
      return <DealActionButton testId="ch-o-done-kc1" label="Выполнен" onClick={noop} />;
    case "buys":
      return doorPurchaseDeskRowActions("invoiced").map((def) => (
        <DealActionButton
          key={def.action}
          testId={`ch-b-${def.action}-kc1`}
          label={def.label}
          variant={def.primary ? "primary" : "secondary"}
          onClick={noop}
        />
      ));
    case "tasks":
      return calcCrewTaskDeskRowActions("new").map((def) => (
        <DealActionButton
          key={def.action}
          testId={`ch-task-${def.action}-kc1`}
          label={def.label}
          variant={def.primary ? "primary" : "secondary"}
          onClick={noop}
        />
      ));
    default:
      return null;
  }
}

function ImplSection({ kind }: { kind: "quotes" | "orders" | "buys" | "tasks" }): ReactElement {
  const noop = () => {};
  const acts = workspaceRowActions(kind);
  const row =
    kind === "quotes" ? (
      <DoorQuoteDealRow item={quoteAccent} dateLabel="вчера" onOpen={noop} actions={acts} />
    ) : kind === "orders" ? (
      <DoorQuoteDealRow item={orderGood} dateLabel="сегодня" onOpen={noop} actions={acts} />
    ) : kind === "buys" ? (
      <DoorPurchaseDeskRow
        item={purchaseAccent}
        dateLabel="вчера"
        quotesById={new Map()}
        onOpen={noop}
        actions={acts}
      />
    ) : (
      <DoorCrewTaskDeskRow item={taskAccent} dateLabel="сегодня" onOpen={noop} actions={acts} />
    );

  return (
    <div className={quotesCss.embed}>
      <section className={quotesCss.listPanel} data-kind={kind}>
        <DoorDeskSelectableRow
          id={`sel-${kind}`}
          selected={false}
          onToggle={noop}
          ariaLabel="Выбрать строку"
        >
          {row}
        </DoorDeskSelectableRow>
      </section>
    </div>
  );
}

async function assertNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

async function assertRowLayout(page: Page, root: string, width: number) {
  const layout = await page.locator(root).first().evaluate((row) => {
    const main =
      row.querySelector<HTMLElement>('[class*="rowMain"]') ??
      row.querySelector<HTMLElement>(".ch-row-main");
    const side =
      row.querySelector<HTMLElement>('[class*="rowSide"]') ??
      row.querySelector<HTMLElement>(".ch-row-side");
    const sum = side?.querySelector("b");
    const pill =
      side?.querySelector<HTMLElement>('[class*="statusPill"]') ??
      side?.querySelector<HTMLElement>(".pill");
    const acts =
      row.querySelector<HTMLElement>('[class*="dealActs"]') ??
      row.querySelector<HTMLElement>(".ch-deal-acts");
    const mainBox = main?.getBoundingClientRect();
    const sideBox = side?.getBoundingClientRect();
    const sumBox = sum?.getBoundingClientRect();
    const pillBox = pill?.getBoundingClientRect();
    const actsBox = acts?.getBoundingClientRect();
    return {
      sideFlex: side ? getComputedStyle(side).flexDirection : "",
      mainBottom: mainBox?.bottom ?? 0,
      sideTop: sideBox?.top ?? 0,
      sideLeft: sideBox?.left ?? 0,
      mainRight: mainBox?.right ?? 0,
      sumTop: sumBox?.top ?? 0,
      pillTop: pillBox?.top ?? 0,
      actsBottom: actsBox?.bottom ?? 0,
      actsTop: actsBox?.top ?? 0,
    };
  });

  expect(layout.sideFlex).toBe("row");

  if (width <= 390) {
    expect(layout.sideTop).toBeGreaterThanOrEqual(layout.mainBottom - 2);
    expect(Math.abs(layout.sumTop - layout.pillTop)).toBeLessThan(6);
    if (layout.actsTop > 0) {
      expect(layout.actsTop).toBeGreaterThanOrEqual(layout.sideTop - 2);
    }
  } else {
    expect(layout.sideLeft).toBeGreaterThan(layout.mainRight - 24);
    expect(Math.abs(layout.sumTop - layout.pillTop)).toBeLessThan(6);
  }
}

async function assertPillColors(page: Page, implRoot: string, tone: "accent" | "good") {
  const match = await page.locator(`${implRoot} [class*="statusPill"]`).first().evaluate((pill, t) => {
    const embed = pill.closest('[class*="embed"]') ?? document.documentElement;
    const probe = document.createElement("span");
    embed.appendChild(probe);
    if (t === "accent") {
      probe.style.color = "var(--accent)";
      probe.style.backgroundColor = "var(--tint)";
    } else {
      probe.style.color = "var(--good)";
    }
    const expected = getComputedStyle(probe);
    const ps = getComputedStyle(pill);
    const out = {
      pillColor: ps.color,
      pillBg: ps.backgroundColor,
      expectedColor: expected.color,
      expectedBg: expected.backgroundColor,
      tone: t,
    };
    probe.remove();
    return out;
  }, tone);

  expect(match.pillColor).toBe(match.expectedColor);
  if (tone === "accent") {
    expect(match.pillBg).toBe(match.expectedBg);
    expect(match.pillBg).not.toBe("rgba(0, 0, 0, 0)");
    expect(match.pillColor).not.toBe("rgb(0, 0, 0)");
  }
}

async function assertDealActionButtonWidths(page: Page, implRoot: string, expectedCount: number) {
  const acts = page.locator(`${implRoot} .${quotesCss.dealActs}`).first();
  await acts.waitFor({ state: "visible" });
  const layout = await acts.evaluate((el) => {
    const buttons = Array.from(el.querySelectorAll("button"));
    const actsWidth = el.getBoundingClientRect().width;
  return {
      actsWidth,
      widths: buttons.map((b) => b.getBoundingClientRect().width),
      count: buttons.length,
    };
  });
  expect(layout.count).toBe(expectedCount);
  for (const w of layout.widths) {
    if (expectedCount === 1) {
      expect(w).toBeGreaterThan(layout.actsWidth * 0.92);
    } else {
      expect(w).toBeGreaterThan(layout.actsWidth * 0.44);
      expect(w).toBeLessThan(layout.actsWidth * 0.56);
    }
  }
}

describe("kc1 door desk list rows layout", () => {
  let browser: Browser;

  const actionCount: Record<"quotes" | "orders" | "buys" | "tasks", number> = {
    quotes: 2,
    orders: 1,
    buys: 2,
    tasks: 1,
  };

  const pillTone: Record<"quotes" | "orders" | "buys" | "tasks", "accent" | "good"> = {
    quotes: "accent",
    orders: "good",
    buys: "accent",
    tasks: "accent",
  };

  beforeAll(() => {
    mkdirSync(ARTIFACT_DIR, { recursive: true });
  });

  beforeAll(async () => {
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  for (const kind of ["quotes", "orders", "buys", "tasks"] as const) {
    it(`layout and snapshots for ${kind} at 390 and 1386`, async () => {
      const { container } = render(<ImplSection kind={kind} />);
      const implMarkup = `<div class="door-wizard ctx-lk embedded-in-cabinet">${container.innerHTML}</div>`;
      const refMarkup = `<div class="door-wizard ctx-lk ch--desk" data-testid="kc1-ref">${referenceRow(kind)}</div>`;
      const split = `<div class="kc1-split"><div><h3>Эталон</h3>${refMarkup}</div><div><h3>Реализация</h3><div data-testid="kc1-impl">${implMarkup}</div></div></div>`;

      for (const theme of THEMES) {
        for (const vp of VIEWPORTS) {
          const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
          await page.setContent(pageHtml(split, theme, `${REF_STYLES}\n${IMPL_STYLES}`), {
            waitUntil: "domcontentloaded",
          });
          await assertNoHorizontalScroll(page);
          await assertRowLayout(
            page,
            `[data-testid="kc1-impl"] [data-kind="${kind}"]`,
            vp.width,
          );
          await assertRowLayout(page, `[data-testid="kc1-ref"] .cd-row`, vp.width);
          if (vp.width === 390) {
            await assertPillColors(page, `[data-testid="kc1-impl"] [data-kind="${kind}"]`, pillTone[kind]);
            await assertDealActionButtonWidths(
              page,
              `[data-testid="kc1-impl"] [data-kind="${kind}"]`,
              actionCount[kind],
            );
          }
          await page.screenshot({
            path: path.join(ARTIFACT_DIR, `kc1-${kind}-${vp.label}-${theme}.png`),
            fullPage: true,
          });
          await page.close();
        }
      }
    });
  }
});