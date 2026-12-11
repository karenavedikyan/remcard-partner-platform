/**
 * Playwright: Telegram iOS UA + shifted visualViewport — sticky topbar bug vs messenger chrome fix.
 * Compares 390px (mobile) and 1386px (desktop); screenshots before/after require running on two commits.
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";

const TELEGRAM_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Telegram-iOS";

const SAFARI_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

const CABINET_CSS = readFileSync(
  path.join(process.cwd(), "src/components/layout/cabinet-messenger-chrome.css"),
  "utf8",
);
const AGENT_SHELL_CSS = readFileSync(
  path.join(process.cwd(), "src/components/layout/agent/AgentAppShell.module.css"),
  "utf8",
);

const SCREENSHOT_DIR = path.join(
  process.cwd(),
  "artifacts/telegram-webview-sticky-bars/screenshots",
);

const MOBILE_HTML = `<!DOCTYPE html>
<html lang="ru" data-theme="dark" data-messenger-in-app="1">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
${AGENT_SHELL_CSS}
${CABINET_CSS}
body { margin: 0; font-family: system-ui, sans-serif; }
.scroll-body { height: 2400px; padding: 16px; background: linear-gradient(#1a1a1a, #333); }
</style>
</head>
<body>
<div class="agentRoot">
  <header class="productTopbar" data-cabinet-sticky-topbar data-testid="topbar">Top bar</header>
  <div class="shell"><main class="mainColumn"><div class="content"><div class="scroll-body">Content</div></div></main></div>
  <nav class="mobileBottom" data-cabinet-mobile-bottom data-testid="bottom">Bottom</nav>
</div>
</body>
</html>`;

async function installShiftedVisualViewport(page: Page, offsetTop: number, height: number) {
  await page.evaluate(
    ({ offsetTop: top, height: h }) => {
      const layoutHeight = window.innerHeight;
      const vv = {
        height: h,
        width: window.innerWidth,
        offsetTop: top,
        offsetLeft: 0,
        scale: 1,
        pageLeft: 0,
        pageTop: top,
        onresize: null,
        onscroll: null,
        addEventListener(type: string, listener: EventListener) {
          window.addEventListener(type, listener);
        },
        removeEventListener(type: string, listener: EventListener) {
          window.removeEventListener(type, listener);
        },
        dispatchEvent: () => true,
      };
      Object.defineProperty(window, "visualViewport", {
        configurable: true,
        value: vv,
      });
      document.documentElement.style.setProperty(
        "--cabinet-vv-layout-bottom",
        `${Math.max(0, layoutHeight - top - h)}px`,
      );
    },
    { offsetTop, height },
  );
}

describe("messenger cabinet chrome (Playwright)", () => {
  let browser: Browser;

  beforeAll(async () => {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  it("documents broken sticky topbar under shifted visualViewport without messenger override", async () => {
    const brokenHtml = MOBILE_HTML.replace('data-messenger-in-app="1"', "").replace(
      'style="--cabinet-vv-layout-bottom: 52px"',
      "",
    );
    const context = await browser.newContext({
      userAgent: TELEGRAM_IOS_UA,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.setContent(brokenHtml);
    await installShiftedVisualViewport(page, 120, 650);
    await page.evaluate(() => window.scrollTo(0, 200));

    const topbarBox = await page.getByTestId("topbar").boundingBox();
    const bottomBox = await page.getByTestId("bottom").boundingBox();
    expect(topbarBox).not.toBeNull();
    expect(bottomBox).not.toBeNull();
    // Sticky top:0 stays at layout y≈0 while visible viewport starts lower — bar appears "floating".
    expect(topbarBox!.y).toBeLessThan(40);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "390-telegram-broken-sticky.png"),
      fullPage: false,
    });
    await context.close();
  });

  it("uses relative topbar and lifted bottom nav at 390px with messenger chrome", async () => {
    const context = await browser.newContext({
      userAgent: TELEGRAM_IOS_UA,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.setContent(MOBILE_HTML);
    await installShiftedVisualViewport(page, 120, 650);
    await page.evaluate(() => window.scrollTo(0, 200));

    const styles = await page.evaluate(() => {
      const top = document.querySelector("[data-testid=topbar]") as HTMLElement;
      const bottom = document.querySelector("[data-testid=bottom]") as HTMLElement;
      const vv = window.visualViewport!;
      const inset = Math.max(0, window.innerHeight - vv.offsetTop - vv.height);
      const ts = getComputedStyle(top);
      const bs = getComputedStyle(bottom);
      return {
        topPosition: ts.position,
        bottomComputed: bs.bottom,
        bottomRect: bottom.getBoundingClientRect().bottom,
        layoutInnerHeight: window.innerHeight,
        expectedInset: inset,
      };
    });

    expect(styles.topPosition).toBe("relative");
    expect(parseFloat(styles.bottomComputed)).toBeCloseTo(styles.expectedInset, 0);
    expect(styles.bottomRect).toBeLessThanOrEqual(styles.layoutInnerHeight - styles.expectedInset + 2);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "390-telegram-messenger-chrome.png"),
      fullPage: false,
    });
    await context.close();
  });

  it("keeps sticky topbar in mobile Safari without messenger flag at 390px", async () => {
    const html = MOBILE_HTML.replace('data-messenger-in-app="1"', "");
    const context = await browser.newContext({
      userAgent: SAFARI_IOS_UA,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.setContent(html);
    const topPosition = await page.evaluate(() => {
      const top = document.querySelector("[data-testid=topbar]") as HTMLElement;
      return getComputedStyle(top).position;
    });
    expect(topPosition).toBe("sticky");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "390-safari-sticky.png"),
      fullPage: false,
    });
    await context.close();
  });

  it("lifts bottom nav with data-cabinet-vv-sync only (mobile gap, Safari UA)", async () => {
    const html = MOBILE_HTML.replace('data-messenger-in-app="1"', 'data-cabinet-vv-sync="1"');
    const context = await browser.newContext({
      userAgent: SAFARI_IOS_UA,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.setContent(html);
    await installShiftedVisualViewport(page, 120, 650);
    await page.evaluate(() => {
      document.documentElement.style.setProperty("--cabinet-vv-layout-bottom", "74px");
    });

    const styles = await page.evaluate(() => {
      const top = document.querySelector("[data-testid=topbar]") as HTMLElement;
      const bottom = document.querySelector("[data-testid=bottom]") as HTMLElement;
      return {
        topPosition: getComputedStyle(top).position,
        bottomComputed: getComputedStyle(bottom).bottom,
      };
    });
    expect(styles.topPosition).toBe("sticky");
    expect(parseFloat(styles.bottomComputed)).toBeGreaterThan(0);
    await context.close();
  });

  it("does not alter desktop topbar at 1386px without messenger flag", async () => {
    const html = MOBILE_HTML.replace('data-messenger-in-app="1"', "");
    const context = await browser.newContext({
      userAgent: SAFARI_IOS_UA,
      viewport: { width: 1386, height: 900 },
    });
    const page = await context.newPage();
    await page.setContent(html);
    const topPosition = await page.evaluate(() => {
      const top = document.querySelector("[data-testid=topbar]") as HTMLElement;
      return getComputedStyle(top).position;
    });
    expect(topPosition).toBe("sticky");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "1386-safari-sticky.png"),
      fullPage: false,
    });
    await context.close();
  });
});