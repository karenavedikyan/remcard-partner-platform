import { chromium } from "playwright";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = "/opt/cursor/artifacts/appeal-branch-permission";
const base = "http://127.0.0.1:5232";

mkdirSync(outDir, { recursive: true });

async function shot(page, name, width) {
  await page.setViewportSize({ width, height: width <= 400 ? 920 : 1100 });
  await page.waitForTimeout(250);
  await page.screenshot({
    path: path.join(outDir, `${name}-${width}.png`),
    fullPage: true,
  });
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

await page.goto(`${base}/?scene=matrix`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="staff-right-appeal-branch"]');
await page.locator('[data-testid="staff-right-appeal-branch"]').scrollIntoViewIfNeeded();
await shot(page, "perm-toggle", 390);
await shot(page, "perm-toggle", 1280);

await page.goto(`${base}/?scene=form-editable`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="ca-prof-field-branch-select"]');
await shot(page, "form-editable", 390);
await shot(page, "form-editable", 1280);

await page.goto(`${base}/?scene=form-readonly`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="ca-prof-field-branch-readonly"]');
await shot(page, "form-readonly", 390);
await shot(page, "form-readonly", 1280);

await browser.close();
console.log("screenshots written to", outDir);
