#!/usr/bin/env node
/**
 * Скриншоты APPROVED: выбор роли (радио), категории readonly (390 и 1280).
 */
import { mkdir, copyFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/supplier-role";
const repoArtifacts = new URL("../artifacts/supplier-role/", import.meta.url).pathname;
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
  await page.getByRole("radio", { name: /Региональный дистрибьютор/i }).waitFor({ timeout: 30_000 });
  await page.getByTestId(scrollTestId).scrollIntoViewIfNeeded();
  const file = `supplier-role-${name}-${width}`;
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
    await capture(page, width, "radios", "pc-sme-sec-role");
    await capture(page, width, "categories", "pc-sme-sec-categories");
  }

  await browser.close();
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
