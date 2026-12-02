#!/usr/bin/env node
/**
 * Скриншоты формы заявки с загруженным логотипом поставщика (390 и 1280).
 */
import { mkdir, copyFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/supplier-logo-upload";
const repoArtifacts = new URL("../artifacts/supplier-logo-upload/", import.meta.url).pathname;
const base = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";

async function forceLightTheme(page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("remcard-theme", "light");
      document.documentElement.setAttribute("data-theme", "light");
    } catch {
      /* ignore */
    }
  });
  await page.emulateMedia({ colorScheme: "light" });
}

async function capture(page, width) {
  await page.setViewportSize({ width, height: width <= 420 ? 1600 : 1100 });
  await forceLightTheme(page);
  await page.goto(`${base}/dev/partner-suppliers-fixture?view=apply`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.getByTestId("pc-sme-card-section").waitFor({ timeout: 30_000 });
  await page.getByTestId("pc-sme-logo-thumb").locator("img").waitFor({ timeout: 15_000 });
  await page.getByTestId("pc-me-preview").locator("img").waitFor({ timeout: 15_000 });
  const name = `supplier-apply-logo-${width}`;
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: true });
  await copyFile(`${outDir}/${name}.png`, `${repoArtifacts}${name}.png`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await forceLightTheme(page);
  await capture(page, 390);
  await capture(page, 1280);
  await browser.close();
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
