#!/usr/bin/env node
/**
 * Скриншоты сохранения карточки APPROVED: успех и ошибка (390 и 1280).
 */
import { mkdir, copyFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/supplier-card-save";
const repoArtifacts = new URL("../artifacts/supplier-card-save/", import.meta.url).pathname;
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

async function captureScenario(page, width, scenario, waitTestId) {
  await page.setViewportSize({ width, height: width <= 420 ? 1800 : 1200 });
  await forceLightTheme(page);
  const url = `${base}/dev/partner-suppliers-fixture?view=apply&status=APPROVED&scenario=${scenario}`;
  await page.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
  await page.getByTestId("pc-sme-submit").waitFor({ timeout: 30_000 });

  if (scenario === "error") {
    await page.getByTestId("pc-sme-submit").click();
    await page.getByTestId("pc-sme-card-errors").waitFor({ timeout: 10_000 });
  } else {
    await page.getByTestId(waitTestId).waitFor({ timeout: 10_000 });
  }

  await page.getByTestId("pc-sme-actions").scrollIntoViewIfNeeded();
  const name = `supplier-card-save-${scenario}-${width}`;
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: true });
  await copyFile(`${outDir}/${name}.png`, `${repoArtifacts}${name}.png`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await forceLightTheme(page);

  for (const width of [390, 1280]) {
    await captureScenario(page, width, "success", "pc-sme-save-ok");
    await captureScenario(page, width, "error", "pc-sme-card-errors");
  }

  await browser.close();
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
