#!/usr/bin/env node
/**
 * Скриншоты окна «Создать сертификат»: шаги 1–2, 390/1280, light/dark.
 */
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/cert-create-dialog";
const repoArtifacts = path.join(process.cwd(), "artifacts", "cert-create-dialog");
const base = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";
const themes = ["light", "dark"];
const widths = [390, 1280];
const steps = [1, 2];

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
  const dialog = page.getByTestId("specialist-certificate-create-dialog");
  await dialog.screenshot({ path: path.join(outDir, file) });
  await copyFile(path.join(outDir, file), path.join(repoArtifacts, file));
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  for (const width of widths) {
    for (const theme of themes) {
      for (const step of steps) {
        const page = await browser.newPage();
        await forceTheme(page, theme);
        await page.setViewportSize({
          width,
          height: width <= 420 ? 1600 : 1100,
        });
        await page.goto(`${base}/dev/cert-create-dialog-fixture?theme=${theme}&step=${step}`, {
          waitUntil: "networkidle",
          timeout: 120_000,
        });
        await page.evaluate((t) => {
          document.documentElement.setAttribute("data-theme", t);
        }, theme);
        await page.getByTestId("specialist-certificate-create-dialog").waitFor({
          timeout: 30_000,
        });
        if (step === 2) {
          await page.getByTestId("cp-stats").waitFor({ timeout: 10_000 });
        }
        const file = `cert-create-step${step}-${theme}-${width}`;
        await shot(page, file);
        await page.close();
        console.log(`saved ${file}.png`);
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
