import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "artifacts", "portfolio-logo-pp");
const BASE = process.env.WPP_SCREENSHOT_BASE ?? "http://127.0.0.1:3000";

const shots = [
  { mode: "empty", width: 390, name: "wpp-step3-empty-390.png" },
  { mode: "empty", width: 1280, name: "wpp-step3-empty-1280.png" },
  { mode: "filled", width: 390, name: "wpp-step3-filled-3photos-390.png" },
  { mode: "filled", width: 1280, name: "wpp-step3-filled-3photos-1280.png" },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();

for (const shot of shots) {
  await page.setViewportSize({ width: shot.width, height: 1400 });
  await page.goto(`${BASE}/profile/partner-public-step-fixture?mode=${shot.mode}`, {
    waitUntil: "networkidle",
  });
  await page.getByTestId("working-profile-partner-public-panel").waitFor({ timeout: 30000 });
  if (shot.mode === "filled") {
    await page.getByTestId("wpp-portfolio-item").first().waitFor({ timeout: 30000 });
  }
  await page.screenshot({
    path: path.join(OUT, shot.name),
    fullPage: true,
  });
}

await browser.close();
console.log(`Screenshots saved to ${OUT}`);