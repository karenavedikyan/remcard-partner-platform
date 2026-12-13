/**
 * Playwright: copy buttons + status lines stay within viewport @ 390 / 1386 px.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import {
  AgentDiscussionInviteResult,
  type AgentDiscussionInviteCreatedSnapshot,
} from "./AgentDiscussionInviteResult";
import { DEFAULT_COPY_ERROR_MESSAGE } from "@/components/ui/useCopyToClipboard";

const VIEWPORTS = [390, 1386] as const;

const GLOBALS_CSS = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const RESULT_CSS = readFileSync(
  path.join(process.cwd(), "src/components/partners/AgentDiscussionInviteResult.module.css"),
  "utf8",
);
const COPY_CSS = readFileSync(
  path.join(process.cwd(), "src/components/ui/CopyButton.module.css"),
  "utf8",
);
const BUTTON_CSS = readFileSync(
  path.join(process.cwd(), "src/components/ui/Button.module.css"),
  "utf8",
);
const FIELD_CSS = readFileSync(
  path.join(process.cwd(), "src/components/ui/FormField.module.css"),
  "utf8",
);

const snapshot: AgentDiscussionInviteCreatedSnapshot = {
  recipientLabel: "Студия света",
  cooperationSubject: "Обсудим свет для клиентов и длинный текст переноса строки",
  url: "https://app.test/invite/discussion/tok-1",
  expiresAt: "2026-12-01T00:00:00.000Z",
};

const noop = () => undefined;

function shareOpenHtml(): string {
  const body = renderToStaticMarkup(
    createElement(AgentDiscussionInviteResult, {
      snapshot,
      shareOpen: true,
      onToggleShare: noop,
      onOpenInviteCard: noop,
      formatExpiry: () => "1 декабря 2026 г.",
    }),
  );
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${GLOBALS_CSS}</style><style>${BUTTON_CSS}</style><style>${FIELD_CSS}</style><style>${COPY_CSS}</style><style>${RESULT_CSS}</style></head>
<body style="margin:0;padding:12px;max-width:100%;box-sizing:border-box;background:#fff">${body}</body></html>`;
}

async function assertNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  expect(metrics.doc).toBeLessThanOrEqual(metrics.inner + 2);
}

async function assertCopyStatusesWithinPanel(page: Page, statusText: string) {
  await page.evaluate((message) => {
    for (const id of [
      "agent-discussion-invite-copy-message-status",
      "agent-discussion-invite-copy-url-status",
    ]) {
      const el = document.querySelector(`[data-testid="${id}"]`);
      if (el instanceof HTMLElement) {
        el.textContent = message;
        el.style.display = "block";
      }
    }
  }, statusText);

  const ok = await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="agent-discussion-invite-share-panel"]');
    if (!panel) return false;
    const panelRight = panel.getBoundingClientRect().right;
    const statusIds = [
      "agent-discussion-invite-copy-message-status",
      "agent-discussion-invite-copy-url-status",
    ];
    for (const id of statusIds) {
      const el = document.querySelector(`[data-testid="${id}"]`);
      if (!el || !(el instanceof HTMLElement)) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) return false;
      if (r.right > panelRight + 1) return false;
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 16;
      if (r.height > lineHeight * 6) return false;
    }
    return true;
  });
  expect(ok).toBe(true);
}

describe("AgentDiscussionInviteResult copy layout (playwright)", () => {
  let browser: Browser;
  let fixtureDir = "";

  beforeAll(async () => {
    browser = await chromium.launch();
    fixtureDir = mkdtempSync(path.join(tmpdir(), "invite-copy-layout-"));
  });

  afterAll(async () => {
    await browser?.close();
    if (fixtureDir) rmSync(fixtureDir, { recursive: true, force: true });
  });

  for (const width of VIEWPORTS) {
    it(`share copy block fits at ${width}px without clipping status lines`, async () => {
      const file = path.join(fixtureDir, `share-${width}.html`);
      writeFileSync(file, shareOpenHtml(), "utf8");
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(`file://${file}`);
      await assertNoHorizontalOverflow(page);
      await assertCopyStatusesWithinPanel(page, DEFAULT_COPY_ERROR_MESSAGE);
      await page.close();
    });
  }
});