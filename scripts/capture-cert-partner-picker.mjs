#!/usr/bin/env node
/**
 * Скриншоты выбора партнёра при выдаче: 390/1280, light/dark, few/many/no-ready/no-needs.
 */
import { mkdir, copyFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/cert-partner-picker";
const repoArtifacts = new URL("../artifacts/cert-partner-picker/", import.meta.url).pathname;
const base = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";
const scenes = ["few", "many", "no-ready", "no-needs"];
const themes = ["light", "dark"];
const widths = [390, 1280];

async function main() {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto(`${base}/dev/cert-partner-picker-fixture`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.waitForSelector('[data-testid="fixture-picker-few-light"]', { timeout: 30_000 });

  for (const width of widths) {
    await page.setViewportSize({ width, height: width <= 420 ? 3200 : 2200 });
    for (const scene of scenes) {
      for (const theme of themes) {
        const testId = `fixture-picker-${scene}-${theme}`;
        const target = page.getByTestId(testId);
        await target.scrollIntoViewIfNeeded();
        const file = `cert-picker-${scene}-${theme}-${width}.png`;
        await target.screenshot({ path: `${outDir}/${file}` });
        await copyFile(`${outDir}/${file}`, `${repoArtifacts}${file}`);
      }
    }
  }

  await browser.close();
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
