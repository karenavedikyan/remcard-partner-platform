/**
 * Playwright: шаг «Заказчик» — список клиентов с вкладками @ 390 / 1386, светлая и тёмная тема.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { WizardCustomerPicker } from "@/components/repair-projects/wizard/WizardCustomerPicker";
import { wizardCliTestRow } from "@/components/repair-projects/wizard/wizard-cli-test-support";
import type { WizardCliPreview } from "@/components/repair-projects/wizard/WizardCliPicker";

const VIEWPORTS = [
  { width: 390, label: "390" },
  { width: 1386, label: "1386" },
] as const;

const THEMES = [
  { id: "light", bodyClass: "" },
  { id: "dark", bodyClass: "", dataTheme: "dark" },
] as const;

const RT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/repair-projects/repair-projects.global.css"),
  "utf8",
);
const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");

const activeRows = [
  wizardCliTestRow({
    id: "c1",
    appealTitle: "Светлана Крылова",
    requestText: "Квартира на Тургенева",
    manualSourceLabel: "Звонок",
  }),
  wizardCliTestRow({
    id: "c2",
    appealTitle: "Игорь Волков",
    requestText: "Двери, 3 шт.",
    manualSourceLabel: "Сайт",
  }),
];

function buildHtml(body: string, theme?: string): string {
  return `<!DOCTYPE html><html lang="ru"${
    theme ? ` data-theme="${theme}"` : ""
  }><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${RT_CSS}</style></head>
<body class="rt-scope"><section class="panel stack rt-wizard" data-testid="rt-wizard-customer" style="padding:16px;max-width:720px">${body}</section></body></html>`;
}

function customerMarkup(preview: WizardCliPreview): string {
  return renderToStaticMarkup(
    createElement(WizardCustomerPicker, {
      custMode: "existing",
      custKind: "person",
      clientAppealId: preview.rowsByBucket?.active?.[0]?.id ?? "c1",
      members: [{ name: "", main: true }],
      org: "",
      hideMasterHints: false,
      onCustMode: () => {},
      onCustKind: () => {},
      onClientAppealId: () => {},
      onMembers: () => {},
      onOrg: () => {},
      cliPreview: preview,
    }),
  );
}

async function assertWidth(page: Page): Promise<string> {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const delta = doc.scrollWidth - window.innerWidth;
    return `scrollWidth - innerWidth = ${delta}`;
  });
}

describe("wizard customer cli picker layout e2e", () => {
  let browser: Browser;
  let dir = "";

  beforeAll(async () => {
    browser = await chromium.launch();
    dir = mkdtempSync(path.join(tmpdir(), "rt-wiz-cli-"));
    const scenes: Array<{ file: string; preview: WizardCliPreview }> = [
      {
        file: "list",
        preview: { bucket: "active", rowsByBucket: { active: activeRows } },
      },
      {
        file: "menu",
        preview: {
          bucket: "active",
          rowsByBucket: { active: activeRows },
          openMenuRowId: "c2",
        },
      },
      {
        file: "rename",
        preview: {
          bucket: "active",
          rowsByBucket: { active: activeRows },
          editingId: "c1",
          editDraft: "Новое имя",
        },
      },
      {
        file: "archive",
        preview: {
          bucket: "archive",
          rowsByBucket: {
            active: activeRows,
            archive: [
              wizardCliTestRow({ id: "a1", appealTitle: "Архивный клиент", requestText: "—" }),
            ],
          },
        },
      },
      {
        file: "trash",
        preview: {
          bucket: "trash",
          rowsByBucket: {
            active: activeRows,
            trash: [wizardCliTestRow({ id: "t1", appealTitle: "Удалённый", requestText: "—" })],
          },
        },
      },
      {
        file: "say",
        preview: {
          bucket: "active",
          rowsByBucket: { active: activeRows },
          flash: "Клиент перемещён в архив. Вернуть можно во вкладке «Архив».",
        },
      },
    ];
    for (const theme of THEMES) {
      for (const scene of scenes) {
        writeFileSync(
          path.join(dir, `${scene.file}-${theme.id}.html`),
          buildHtml(customerMarkup(scene.preview), theme.dataTheme),
          "utf8",
        );
      }
    }
  });

  afterAll(async () => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    await browser?.close();
  });

  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      for (const scene of ["list", "menu", "rename", "archive", "trash", "say"] as const) {
        it(`${scene} ${vp.label}px ${theme.id}`, async () => {
          const page = await browser.newPage({ viewport: { width: vp.width, height: 900 } });
          await page.goto(`file://${path.join(dir, `${scene}-${theme.id}.html`)}`);
          expect(await page.getByTestId("rt-cli").count()).toBe(1);
          const line = await assertWidth(page);
          expect(line).toBe("scrollWidth - innerWidth = 0");
          await page.close();
        });
      }
    }
  }
});