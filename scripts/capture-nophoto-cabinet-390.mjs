import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/nophoto-placeholder-cabinet-390";
const base = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";

async function shot(page, name) {
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: true });
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const url = `${base}/catalog/dev-fixture?scenario=nophoto390`;
  await page.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
  await page.getByTestId("pc-select-nophoto-demo").check();
  await page.getByTestId("pc-select-placeholder-demo").check();
  await shot(page, "01-bulk-bar-390");
  await page.getByTestId("pc-model-nophoto-demo").locator("button.pc-row-main").click();
  await page.getByTestId("pc-nophoto-offer").waitFor({ timeout: 15_000 });
  await shot(page, "02-model-offer-390");
  await browser.close();
  console.log(`Saved screenshots to ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});