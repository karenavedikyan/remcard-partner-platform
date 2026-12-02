#!/usr/bin/env node
/**
 * Скриншоты APPROVED: роль/категории readonly, условия редактируемы (390 и 1280).
 */
import { mkdir, copyFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/supplier-conditions";
const repoArtifacts = new URL("../artifacts/supplier-conditions/", import.meta.url).pathname;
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

async function capture(page, width, name, scrollTestId) {
  await page.setViewportSize({ width, height: width <= 420 ? 2200 : 1400 });
  await forceLightTheme(page);
  const url = `${base}/dev/partner-suppliers-fixture?view=apply&status=APPROVED&scenario=success`;
  await page.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
  await page.getByTestId("pc-sme-role-readonly").waitFor({ timeout: 30_000 });
  await page.getByTestId(scrollTestId).scrollIntoViewIfNeeded();
  const file = `supplier-conditions-${name}-${width}`;
  await page.screenshot({ path: `${outDir}/${file}.png`, fullPage: true });
  await copyFile(`${outDir}/${file}.png`, `${repoArtifacts}${file}.png`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await forceLightTheme(page);

  for (const width of [390, 1280]) {
    await capture(page, width, "readonly", "pc-sme-sec-role");
    await capture(page, width, "form", "pc-sme-actions");
  }

  await browser.close();
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
