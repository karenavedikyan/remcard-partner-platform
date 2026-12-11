/** UA subpatterns for Telegram / MAX in-app browsers (keep in sync with MESSENGER_IN_APP_BOOT_SCRIPT). */
export const MESSENGER_IN_APP_UA_PATTERNS = [
  "Telegram-(?:iOS|Android|macOS|iPad)",
  "MAX-(?:iOS|Android)",
  "MaxMessenger",
] as const;

export function isMessengerInAppBrowserUserAgent(userAgent: string): boolean {
  const ua = userAgent.trim();
  if (!ua) return false;
  return MESSENGER_IN_APP_UA_PATTERNS.some((src) => new RegExp(src, "i").test(ua));
}

export function hasMessengerWebAppBridge(win: Window & typeof globalThis): boolean {
  return Boolean(win.Telegram?.WebApp ?? win.WebApp);
}

export function detectMessengerInAppBrowser(
  win?: Window & typeof globalThis,
): boolean {
  if (!win) return false;
  if (hasMessengerWebAppBridge(win)) return true;
  return isMessengerInAppBrowserUserAgent(win.navigator.userAgent ?? "");
}

export const MESSENGER_IN_APP_HTML_ATTR = "data-messenger-in-app";

export function applyMessengerInAppHtmlFlag(win: Window & typeof globalThis): boolean {
  const active = detectMessengerInAppBrowser(win);
  if (active) {
    win.document.documentElement.setAttribute(MESSENGER_IN_APP_HTML_ATTR, "1");
  } else {
    win.document.documentElement.removeAttribute(MESSENGER_IN_APP_HTML_ATTR);
  }
  return active;
}

/** CSS variable: gap between layout viewport bottom and visual viewport bottom (px). */
export const CABINET_VISUAL_VIEWPORT_BOTTOM_VAR = "--cabinet-vv-layout-bottom";

export function readVisualViewportLayoutBottomInset(win: Window & typeof globalThis): number {
  const vv = win.visualViewport;
  if (!vv) return 0;
  return Math.max(0, win.innerHeight - vv.offsetTop - vv.height);
}

export function syncCabinetVisualViewportBottomCss(win: Window & typeof globalThis): void {
  const px = readVisualViewportLayoutBottomInset(win);
  win.document.documentElement.style.setProperty(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR, `${px}px`);
}

export function clearCabinetVisualViewportBottomCss(win: Window & typeof globalThis): void {
  win.document.documentElement.style.removeProperty(CABINET_VISUAL_VIEWPORT_BOTTOM_VAR);
}

function buildBootUaExpression(): string {
  return MESSENGER_IN_APP_UA_PATTERNS.map((src) => `/${src}/i.test(ua)`).join("||");
}

/** Runs in <head> before paint — must mirror detectMessengerInAppBrowser (UA + bridge). */
export const MESSENGER_IN_APP_BOOT_SCRIPT = `(function(){try{var ua=navigator.userAgent||"";var byUa=${buildBootUaExpression()};var byBridge=!!((window.Telegram&&window.Telegram.WebApp)||window.WebApp);if(byUa||byBridge){document.documentElement.setAttribute("${MESSENGER_IN_APP_HTML_ATTR}","1");}}catch(e){}})();`;