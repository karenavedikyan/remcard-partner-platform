import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const outDir = "/opt/cursor/artifacts";
const base = "http://127.0.0.1:5231";
fs.mkdirSync(outDir, { recursive: true });

const scenes = [
  { scene: "both-missing", name: "coop-card-both-missing" },
  { scene: "one-agreed", name: "coop-card-one-agreed" },
  { scene: "waiting", name: "coop-card-waiting" },
  { scene: "invite-in", name: "invite-dialog-incoming", query: "scene=invite-in&direction=INVITER_RECEIVES" },
  { scene: "invite-out", name: "invite-dialog-outgoing", query: "scene=invite-out&direction=INVITER_ISSUES" },
];

async function shot(page, name, width) {
  await page.setViewportSize({ width, height: 1100 });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(outDir, `${name}-${width}.png`),
    fullPage: true,
  });
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

for (const item of scenes) {
  const query = item.query ?? `scene=${item.scene}`;
  await page.goto(`${base}/?${query}`, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="two-way-invite-harness"]', { timeout: 15000 });
  if (item.scene.startsWith("invite")) {
    await page.waitForSelector('[data-testid="partner-direct-invite-dialog"]', { timeout: 15000 });
  } else {
    await page.waitForSelector('[data-testid="agent-partner-search-result-cooperation"]', {
      timeout: 15000,
    });
  }
  await shot(page, item.name, 390);
  await shot(page, item.name, 1280);
}

await browser.close();
console.log("screenshots written to", outDir);
