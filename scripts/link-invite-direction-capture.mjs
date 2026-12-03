#!/usr/bin/env node
/**
 * Screenshots for cabinet link-invite direction wizard (dev fixture only).
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.LINK_INVITE_CAPTURE_BASE ?? "http://127.0.0.1:3000";
const OUT = process.env.LINK_INVITE_CAPTURE_OUT ?? path.join("/opt/cursor/artifacts");

const SCENES = [
  "step1-incoming",
  "step1-outgoing",
  "step2-incoming",
  "step2-outgoing",
  "step3-incoming",
  "step3-outgoing",
];
const THEMES = ["light", "dark"];
const VIEWPORTS = [
  { name: "390", width: 390, height: 844 },
  { name: "1280", width: 1280, height: 900 },
];

async function hideNextDevBadge(page) {
  await page.evaluate(() => {
    const id = "link-invite-dir-capture-hide-next-badge";
    if (document.getElementById(id)) return;
    const style = document.createElement("style");
    style.id = id;
    style.textContent =
      "#__nextjs-build-indicator, nextjs-portal, [data-nextjs-toast], #devtools-indicator { display: none !important; }";
    document.head.appendChild(style);
  });
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      for (const theme of THEMES) {
        for (const scene of SCENES) {
          const url = `${BASE}/dev/link-invite-direction-fixture?scene=${scene}&theme=${theme}`;
          await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
          await page.waitForSelector('[data-testid="partner-link-invite-wizard"]', {
            timeout: 30_000,
          });
          const expectedDir = scene.includes("outgoing") ? "outgoing" : "incoming";
          if (scene.startsWith("step1")) {
            await page.waitForSelector(
              `[data-testid="link-invite-direction"][data-dir="${expectedDir}"]`,
              { timeout: 10_000 },
            );
          } else if (scene.startsWith("step3")) {
            await page.waitForSelector(
              `[data-testid="invite-review-direction"][data-dir="${expectedDir}"]`,
              { timeout: 10_000 },
            );
          } else {
            await page.waitForSelector('[aria-label="Варианты приглашения"]', {
              timeout: 10_000,
            });
          }
          await hideNextDevBadge(page);
          const file = path.join(OUT, `link_invite_dir_${scene}_${theme}_${vp.name}.png`);
          await page.screenshot({ path: file, fullPage: true });
          console.log("wrote", file);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
