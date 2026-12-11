/** UA subpatterns (keep in sync with MESSENGER_IN_APP_BOOT_SCRIPT). */
export const MESSENGER_IN_APP_UA_PATTERNS = [
  "Telegram-(?:iOS|Android|macOS|iPad)",
  "MAX-(?:iOS|Android)",
  "MaxMessenger",
] as const;

export const CABINET_MOBILE_MAX_WIDTH_PX = 820;
export const VISUAL_VIEWPORT_GAP_THRESHOLD_PX = 2;

export const MESSENGER_IN_APP_HTML_ATTR = "data-messenger-in-app";
/** Bottom/sheet chrome follows visual viewport (no sticky-top override). */
export const CABINET_VV_SYNC_HTML_ATTR = "data-cabinet-vv-sync";

export const CABINET_VISUAL_VIEWPORT_BOTTOM_VAR = "--cabinet-vv-layout-bottom";

export type MessengerInAppStaticProbe = {
  userAgent: string;
  href: string;
  hash: string;
  search: string;
  referrer: string;
  hasTelegramWebApp: boolean;
  hasMaxWebApp: boolean;
  hasTelegramWebview: boolean;
  hasTelegramWebviewProxy: boolean;
  hasTelegramWebviewProxyProto: boolean;
  hasTelegramGameProxy: boolean;
};

export function isMessengerInAppBrowserUserAgent(userAgent: string): boolean {
  const ua = userAgent.trim();
  if (!ua) return false;
  return MESSENGER_IN_APP_UA_PATTERNS.some((src) => new RegExp(src, "i").test(ua));
}

export function hasTelegramWebAppUrlMarkers(hash: string, search: string, href = ""): boolean {
  const blob = `${hash} ${search} ${href}`;
  return /tgWebApp/i.test(blob);
}

const MESSENGER_REFERRER_RE =
  /^https?:\/\/([^/]+\.)?(t\.me|telegram\.org|telegram\.me|web\.telegram\.org)\//i;

export function isMessengerInAppReferrer(referrer: string): boolean {
  const ref = referrer.trim();
  if (!ref) return false;
  return MESSENGER_REFERRER_RE.test(ref);
}

export function readMessengerInAppStaticProbe(
  win: Window & typeof globalThis,
): MessengerInAppStaticProbe {
  const nav = win.navigator;
  const doc = win.document;
  const w = win as Window & {
    Telegram?: { WebApp?: unknown };
    WebApp?: unknown;
    TelegramWebview?: unknown;
    TelegramWebviewProxy?: unknown;
    TelegramWebviewProxyProto?: unknown;
    TelegramGameProxy?: unknown;
  };
  return {
    userAgent: nav.userAgent ?? "",
    href: win.location?.href ?? "",
    hash: win.location?.hash ?? "",
    search: win.location?.search ?? "",
    referrer: doc.referrer ?? "",
    hasTelegramWebApp: Boolean(w.Telegram?.WebApp),
    hasMaxWebApp: Boolean(w.WebApp),
    hasTelegramWebview: "TelegramWebview" in w,
    hasTelegramWebviewProxy: "TelegramWebviewProxy" in w,
    hasTelegramWebviewProxyProto: "TelegramWebviewProxyProto" in w,
    hasTelegramGameProxy: "TelegramGameProxy" in w,
  };
}

export function hasMessengerInAppStaticSignals(
  win: Window & typeof globalThis,
): boolean {
  const probe = readMessengerInAppStaticProbe(win);
  if (isMessengerInAppBrowserUserAgent(probe.userAgent)) return true;
  if (probe.hasTelegramWebApp || probe.hasMaxWebApp) return true;
  if (
    probe.hasTelegramWebview ||
    probe.hasTelegramWebviewProxy ||
    probe.hasTelegramWebviewProxyProto ||
    probe.hasTelegramGameProxy
  ) {
    return true;
  }
  if (hasTelegramWebAppUrlMarkers(probe.hash, probe.search, probe.href)) return true;
  if (isMessengerInAppReferrer(probe.referrer)) return true;
  return false;
}

/** @deprecated use hasMessengerInAppStaticSignals */
export function hasMessengerWebAppBridge(win: Window & typeof globalThis): boolean {
  return readMessengerInAppStaticProbe(win).hasTelegramWebApp || readMessengerInAppStaticProbe(win).hasMaxWebApp;
}

/** @deprecated use hasMessengerInAppStaticSignals */
export function detectMessengerInAppBrowser(win?: Window & typeof globalThis): boolean {
  if (!win) return false;
  return hasMessengerInAppStaticSignals(win);
}

export type VisualViewportLayoutGap = {
  offsetTop: number;
  heightDelta: number;
  hasDiscrepancy: boolean;
};

export function readVisualViewportLayoutGap(
  win: Window & typeof globalThis,
): VisualViewportLayoutGap {
  const vv = win.visualViewport;
  if (!vv) {
    return { offsetTop: 0, heightDelta: 0, hasDiscrepancy: false };
  }
  const offsetTop = Math.max(0, vv.offsetTop);
  const heightDelta = Math.abs(win.innerHeight - vv.height);
  const hasDiscrepancy =
    offsetTop > 0 || heightDelta > VISUAL_VIEWPORT_GAP_THRESHOLD_PX;
  return { offsetTop, heightDelta, hasDiscrepancy };
}

export function isMobileCoarsePointerCabinet(
  win: Window & typeof globalThis,
): boolean {
  if (win.innerWidth > CABINET_MOBILE_MAX_WIDTH_PX) return false;
  if (typeof win.matchMedia !== "function") return false;
  return win.matchMedia("(pointer: coarse)").matches;
}

export type CabinetChromeState = {
  staticMessenger: boolean;
  mobileCoarse: boolean;
  viewportGap: boolean;
  messengerInApp: boolean;
  vvBottomSync: boolean;
};

export function resolveCabinetChromeState(
  win: Window & typeof globalThis,
): CabinetChromeState {
  const staticMessenger = hasMessengerInAppStaticSignals(win);
  const mobileCoarse = isMobileCoarsePointerCabinet(win);
  const viewportGap = readVisualViewportLayoutGap(win).hasDiscrepancy;
  const behavioralMessenger = mobileCoarse && viewportGap;
  return {
    staticMessenger,
    mobileCoarse,
    viewportGap,
    messengerInApp: staticMessenger || behavioralMessenger,
    vvBottomSync: mobileCoarse && viewportGap,
  };
}

export function applyCabinetChromeHtmlFlags(
  win: Window & typeof globalThis,
  state = resolveCabinetChromeState(win),
): CabinetChromeState {
  const root = win.document.documentElement;
  if (state.messengerInApp) {
    root.setAttribute(MESSENGER_IN_APP_HTML_ATTR, "1");
  } else {
    root.removeAttribute(MESSENGER_IN_APP_HTML_ATTR);
  }
  if (state.vvBottomSync) {
    root.setAttribute(CABINET_VV_SYNC_HTML_ATTR, "1");
  } else {
    root.removeAttribute(CABINET_VV_SYNC_HTML_ATTR);
  }
  return state;
}

/** @deprecated */
export function applyMessengerInAppHtmlFlag(win: Window & typeof globalThis): boolean {
  return applyCabinetChromeHtmlFlags(win).messengerInApp;
}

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

/** Inline boot: static messenger markers + early mobile/visualViewport gap (scrollY===0). */
export const MESSENGER_IN_APP_BOOT_SCRIPT = `(function(){try{var ua=navigator.userAgent||"";function staticSignals(){if(${buildBootUaExpression()})return true;if(window.Telegram&&window.Telegram.WebApp)return true;if(window.WebApp)return true;if("TelegramWebview" in window)return true;if("TelegramWebviewProxy" in window)return true;if("TelegramWebviewProxyProto" in window)return true;if("TelegramGameProxy" in window)return true;var h=location.hash||"",s=location.search||"",href=location.href||"";if(/tgWebApp/i.test(h+s+href))return true;var ref=document.referrer||"";if(/^https?:\\/\\/([^/]+\\.)?(t\\.me|telegram\\.org|telegram\\.me|web\\.telegram\\.org)\\//i.test(ref))return true;return false}function mobileCoarse(){return window.innerWidth<=${CABINET_MOBILE_MAX_WIDTH_PX}&&window.matchMedia&&window.matchMedia("(pointer: coarse)").matches}function vvGap(){var vv=window.visualViewport;if(!vv)return false;if((window.scrollY||0)>0)return false;var top=vv.offsetTop||0;var d=Math.abs(window.innerHeight-vv.height);return top>0||d>${VISUAL_VIEWPORT_GAP_THRESHOLD_PX}}var staticM=staticSignals();var gap=vvGap();var mobile=mobileCoarse();if(staticM||(mobile&&gap)){document.documentElement.setAttribute("${MESSENGER_IN_APP_HTML_ATTR}","1")}if(mobile&&gap){document.documentElement.setAttribute("${CABINET_VV_SYNC_HTML_ATTR}","1")}}catch(e){}})();`;