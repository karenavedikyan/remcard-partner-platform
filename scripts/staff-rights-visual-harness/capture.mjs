import { chromium } from "playwright";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = "/opt/cursor/artifacts/staff-rights-checkboxes";
const base = "http://127.0.0.1:5234";

mkdirSync(outDir, { recursive: true });

async function shot(page, name, width) {
  await page.setViewportSize({ width, height: width <= 400 ? 1200 : 1400 });
  await page.waitForTimeout(300);
  await page.screenshot({
    path: path.join(outDir, `${name}-${width}.png`),
    fullPage: true,
  });
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

for (const employer of ["company", "store"]) {
  for (const theme of ["light", "dark"]) {
    await page.goto(`${base}/?employer=${employer}&theme=${theme}`, { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="staff-right-requests"]');
    const prefix = `${employer}-${theme}`;
    await shot(page, `${prefix}-matrix`, 390);
    await shot(page, `${prefix}-matrix`, 1386);
  }
}

await browser.close();
console.log("screenshots written to", outDir);