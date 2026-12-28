/**
 * Playwright: Telegram iOS UA + shifted visualViewport — sticky topbar bug vs messenger chrome fix.
 * Compares 390px (mobile) and 1386px (desktop); screenshots before/after require running on two commits.
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import { MESSENGER_IN_APP_BOOT_SCRIPT } from "@/lib/messenger-in-app-browser";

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
const APP_SHELL_CSS = readFileSync(
  path.join(process.cwd(), "src/components/layout/AppShell.module.css"),
  "utf8",
);
const GLOBAL_ROOT_VARS = `:root{--bg:#f6f5f3;--surface:#fff;--line:#e5e5df;--ink:#252923;--muted:#6c706a;--offset:#f2f1ee;--primary:#c12b2f;--soft:#fcf0ed;--primary-fg:#fff;--accent-fill:#c12b2f;--sidebar-width:14.875rem;--content-max:81.875rem;--topbar-height:4.75rem;--space-3:0.75rem;--space-4:1rem;--space-5:1.25rem;--radius-lg:16px;--radius-sm:8px;--font-body:system-ui,sans-serif}`;
const TELEGRAM_ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36 Telegram-Android/11.4.2";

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

function doorsCalculatorCabinetHtml(chromeBundleJs: string): string {
  return `<!DOCTYPE html>
<html lang="ru" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
${GLOBAL_ROOT_VARS}
${APP_SHELL_CSS}
${CABINET_CSS}
body { margin: 0; font-family: system-ui, sans-serif; }
.main-fill { min-height: 2400px; padding: 16px; }
</style>
<script>${MESSENGER_IN_APP_BOOT_SCRIPT}</script>
<script>${chromeBundleJs}</script>
</head>
<body>
<div class="shell" data-path="/doors-calculator">
  <div class="main">
    <header class="topbar" data-cabinet-sticky-topbar data-testid="topbar">Калькулятор дверей</header>
    <main class="content"><div class="main-fill" data-testid="scroll-body">Doors calculator</div></main>
  </div>
</div>
<script>
(function () {
  var chrome = window.__cabinetChrome;
  var vvHeight = window.innerHeight;
  var vv = {
    height: vvHeight,
    width: window.innerWidth,
    offsetTop: 0,
    offsetLeft: 0,
    scale: 1,
    pageLeft: 0,
    pageTop: 0,
    addEventListener: function (type, listener) { window.addEventListener(type, listener); },
    removeEventListener: function (type, listener) { window.removeEventListener(type, listener); },
    dispatchEvent: function () { return true; },
  };
  Object.defineProperty(window, "visualViewport", { configurable: true, value: vv });
  function sync() {
    var state = chrome.applyCabinetChromeHtmlFlags(window);
    if (state.vvBottomSync || state.messengerInApp) {
      chrome.syncCabinetVisualViewportBottomCss(window);
    } else {
      chrome.clearCabinetVisualViewportBottomCss(window);
    }
    return state;
  }
  function onScrollLikeHook() {
  if (window.scrollY >= 100) {
      vv.height = window.innerHeight - 17;
      vv.scale = 1.02;
    } else {
      vv.height = window.innerHeight;
      vv.scale = 1;
    }
    sync();
  }
  onScrollLikeHook();
  window.addEventListener("scroll", onScrollLikeHook, { passive: true });
  window.addEventListener("resize", onScrollLikeHook);
})();
</script>
</body>
</html>`;
}

describe("messenger cabinet chrome (Playwright)", () => {
  let browser: Browser;
  let chromeBundleJs = "";

  beforeAll(async () => {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const esbuildBin = path.join(process.cwd(), "node_modules/.bin/esbuild");
    const entryFile = path.join(os.tmpdir(), `cabinet-chrome-entry-${process.pid}.ts`);
    const outFile = path.join(os.tmpdir(), `cabinet-chrome-bundle-${process.pid}.js`);
    writeFileSync(
      entryFile,
      `import * as chrome from ${JSON.stringify(path.join(process.cwd(), "src/lib/messenger-in-app-browser.ts"))};\n(window as unknown as { __cabinetChrome: typeof chrome }).__cabinetChrome = chrome;\n`,
    );
    execSync(
      [
        esbuildBin,
        entryFile,
        "--bundle",
        "--platform=browser",
        "--format=iife",
        `--outfile=${outFile}`,
        `--alias:@=${path.join(process.cwd(), "src")}`,
      ].join(" "),
      { cwd: process.cwd(), stdio: "pipe" },
    );
    chromeBundleJs = readFileSync(outFile, "utf8");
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

  it("keeps sticky topbar on /doors-calculator layout when scroll toggles visualViewport gap (390px touch)", async () => {
    const html = doorsCalculatorCabinetHtml(chromeBundleJs);
    const context = await browser.newContext({
      userAgent: SAFARI_IOS_UA,
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.setContent(html);

    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForFunction(() => window.scrollY >= 600);

    const scrolledSafari = await page.evaluate(() => {
      const top = document.querySelector("[data-testid=topbar]") as HTMLElement;
      const ts = getComputedStyle(top);
      return {
        messengerAttr: document.documentElement.getAttribute("data-messenger-in-app"),
        vvSyncAttr: document.documentElement.getAttribute("data-cabinet-vv-sync"),
        topPosition: ts.position,
        topValue: ts.top,
        topRectTop: top.getBoundingClientRect().top,
        scrollY: window.scrollY,
        vvHeight: window.visualViewport?.height ?? 0,
      };
    });
    expect(scrolledSafari.messengerAttr).toBeNull();
    expect(scrolledSafari.vvSyncAttr).toBe("1");
    expect(scrolledSafari.topPosition).toBe("sticky");
    expect(scrolledSafari.topValue).toBe("0px");
    expect(scrolledSafari.topRectTop).toBeGreaterThanOrEqual(-2);
    expect(scrolledSafari.topRectTop).toBeLessThan(8);
    expect(scrolledSafari.scrollY).toBeGreaterThanOrEqual(600);
    expect(Math.abs(scrolledSafari.vvHeight - 844)).toBeGreaterThan(2);

    await page.evaluate(() => window.scrollTo(0, 0));
    const atTopSafari = await page.evaluate(() => {
      const top = document.querySelector("[data-testid=topbar]") as HTMLElement;
      return {
        messengerAttr: document.documentElement.getAttribute("data-messenger-in-app"),
        topPosition: getComputedStyle(top).position,
      };
    });
    expect(atTopSafari.messengerAttr).toBeNull();
    expect(atTopSafari.topPosition).toBe("sticky");

    await context.close();

    const telegramContext = await browser.newContext({
      userAgent: TELEGRAM_IOS_UA,
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const tgPage = await telegramContext.newPage();
    await tgPage.setContent(html);
    await tgPage.evaluate(() => window.scrollTo(0, 600));
    await tgPage.waitForFunction(() => window.scrollY >= 600);

    const scrolledTelegram = await tgPage.evaluate(() => {
      const top = document.querySelector("[data-testid=topbar]") as HTMLElement;
      return {
        messengerAttr: document.documentElement.getAttribute("data-messenger-in-app"),
        topPosition: getComputedStyle(top).position,
      };
    });
    expect(scrolledTelegram.messengerAttr).toBe("1");
    expect(scrolledTelegram.topPosition).toBe("relative");

    await tgPage.evaluate(() => window.scrollTo(0, 0));
    const atTopTelegram = await tgPage.evaluate(() => {
      const top = document.querySelector("[data-testid=topbar]") as HTMLElement;
      return {
        messengerAttr: document.documentElement.getAttribute("data-messenger-in-app"),
        topPosition: getComputedStyle(top).position,
      };
    });
    expect(atTopTelegram.messengerAttr).toBe("1");
    expect(atTopTelegram.topPosition).toBe("relative");
    await telegramContext.close();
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

  it("keeps business slide-out sidebar fixed at 390px with messenger flag (menu open)", async () => {
    const businessHtml = `<!DOCTYPE html>
<html lang="ru" data-theme="light" data-messenger-in-app="1">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
${GLOBAL_ROOT_VARS}
${APP_SHELL_CSS}
${CABINET_CSS}
body { margin: 0; font-family: system-ui, sans-serif; }
.main-fill { min-height: 900px; padding: 16px; }
</style>
</head>
<body>
<div class="shell" data-testid="shell">
  <aside class="sidebar" data-cabinet-sticky-sidebar data-testid="sidebar" aria-label="Nav">Side</aside>
  <div class="main">
    <header class="topbar" data-cabinet-sticky-topbar data-testid="topbar">
      <div class="topbarStart">
        <button type="button" class="mobileMenuButton" data-testid="menu-open" aria-label="Меню">☰</button>
      </div>
    </header>
    <main class="content"><div class="main-fill">Projects body</div></main>
  </div>
  <nav class="mobileBottom" data-cabinet-mobile-bottom data-testid="bottom">Bottom</nav>
</div>
<script>
document.querySelector("[data-testid=menu-open]")?.addEventListener("click", () => {
  document.querySelector("[data-testid=sidebar]")?.classList.add("sidebarOpen");
  const backdrop = document.createElement("button");
  backdrop.type = "button";
  backdrop.className = "sidebarBackdrop";
  backdrop.dataset.testid = "backdrop";
  backdrop.setAttribute("aria-label", "Закрыть");
  document.querySelector(".shell")?.prepend(backdrop);
});
</script>
</body>
</html>`;

    const context = await browser.newContext({
      userAgent: TELEGRAM_ANDROID_UA,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.setContent(businessHtml);

    const before = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      topY: (document.querySelector("[data-testid=topbar]") as HTMLElement).getBoundingClientRect().top,
      scrollY: window.scrollY,
    }));
    expect(before.scrollY).toBe(0);

    await page.getByTestId("menu-open").click();

    const after = await page.evaluate(() => {
      const sidebar = document.querySelector("[data-testid=sidebar]") as HTMLElement;
      const topbar = document.querySelector("[data-testid=topbar]") as HTMLElement;
      const bottom = document.querySelector("[data-testid=bottom]") as HTMLElement;
      return {
        scrollHeight: document.documentElement.scrollHeight,
        sidebarPosition: getComputedStyle(sidebar).position,
        backdropPosition: getComputedStyle(
          document.querySelector("[data-testid=backdrop]") as HTMLElement,
        ).position,
        topY: topbar.getBoundingClientRect().top,
        bottomPosition: getComputedStyle(bottom).position,
        scrollY: window.scrollY,
      };
    });

    expect(after.sidebarPosition).toBe("fixed");
    expect(after.backdropPosition).toBe("fixed");
    expect(after.bottomPosition).toBe("fixed");
    expect(after.scrollHeight).toBe(before.scrollHeight);
    expect(after.topY).toBe(0);
    await context.close();
  });

  it("uses in-flow sidebar and relative topbar at 1280px with messenger flag", async () => {
    const businessHtml = `<!DOCTYPE html>
<html lang="ru" data-theme="light" data-messenger-in-app="1">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
${GLOBAL_ROOT_VARS}
${APP_SHELL_CSS}
${CABINET_CSS}
body { margin: 0; }
.main-fill { min-height: 1200px; }
</style>
</head>
<body>
<div class="shell">
  <aside class="sidebar" data-cabinet-sticky-sidebar data-testid="sidebar">Side</aside>
  <div class="main">
    <header class="topbar" data-cabinet-sticky-topbar data-testid="topbar">Top</header>
    <main class="content"><div class="main-fill">Desktop</div></main>
  </div>
</div>
</body>
</html>`;

    const context = await browser.newContext({
      userAgent: TELEGRAM_ANDROID_UA,
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    await page.setContent(businessHtml);

    const layout = await page.evaluate(() => {
      const sidebar = document.querySelector("[data-testid=sidebar]") as HTMLElement;
      const topbar = document.querySelector("[data-testid=topbar]") as HTMLElement;
      return {
        sidebarPosition: getComputedStyle(sidebar).position,
        topbarPosition: getComputedStyle(topbar).position,
      };
    });

    expect(layout.sidebarPosition).toBe("relative");
    expect(layout.topbarPosition).toBe("relative");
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