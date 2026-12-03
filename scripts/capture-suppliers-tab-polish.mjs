#!/usr/bin/env node
/**
 * Скриншоты вкладки «Поставщики»: 390/1280, light/dark.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/suppliers-tab-polish";
const repoArtifacts = path.join(process.cwd(), "artifacts", "suppliers-tab-polish");
const base = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";
const themes = ["light", "dark"];
const widths = [390, 1280];

async function forceTheme(page, theme) {
  await page.addInitScript((t) => {
    try {
      localStorage.setItem("remcard-theme", t);
      document.documentElement.setAttribute("data-theme", t);
    } catch {
      /* ignore */
    }
  }, theme);
  await page.emulateMedia({ colorScheme: theme === "dark" ? "dark" : "light" });
}

async function shot(page, name) {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });
  const file = `${name}.png`;
  await page.screenshot({ path: path.join(outDir, file), fullPage: true });
  await page.screenshot({ path: path.join(repoArtifacts, file), fullPage: true });
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  for (const width of widths) {
    for (const theme of themes) {
      const page = await browser.newPage();
      await forceTheme(page, theme);
      await page.setViewportSize({ width, height: width <= 420 ? 1600 : 1000 });
      await page.goto(`${base}/dev/partner-suppliers-fixture?theme=${theme}`, {
        waitUntil: "networkidle",
        timeout: 120_000,
      });
      await page.getByTestId("pc-suppliers-tab").waitFor({ timeout: 30_000 });
      await page.getByTestId("pc-sup-open-tandoor").waitFor({ timeout: 30_000 });
      const file = `suppliers-list-${theme}-${width}`;
      await shot(page, file);
      await page.close();
      console.log(`saved ${file}.png`);
    }
  }
  await browser.close();
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
