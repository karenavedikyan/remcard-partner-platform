#!/usr/bin/env node
/**
 * Скриншоты блока «Направления из рабочего профиля» в карточке модерации партнёра (390 и 1280).
 */
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const outDir = "/opt/cursor/artifacts/admin-working-dirs";
const repoArtifacts = path.join(repoRoot, "artifacts/admin-working-dirs");
const baseUrl = "http://127.0.0.1:5231";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForServer(url, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await sleep(400);
  }
  throw new Error(`Harness server did not start at ${url}`);
}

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
  await page.setViewportSize({ width, height: width <= 420 ? 2200 : 1400 });
  await forceLightTheme(page);
  await page.goto(baseUrl, { waitUntil: "networkidle", timeout: 120_000 });
  await page.getByTestId("partner-working-directions").waitFor({ timeout: 30_000 });
  await page.getByTestId("partner-working-directions").scrollIntoViewIfNeeded();
  const file = `admin-working-dirs-${width}`;
  await page.screenshot({ path: path.join(outDir, `${file}.png`), fullPage: true });
  await copyFile(path.join(outDir, `${file}.png`), path.join(repoArtifacts, `${file}.png`));
}

async function main() {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });

  const server = await createServer({
    configFile: path.join(repoRoot, "scripts/admin-working-dirs-visual-harness/vite.config.ts"),
  });
  await server.listen(5231, "127.0.0.1");
  await waitForServer(baseUrl);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await forceLightTheme(page);

  for (const width of [390, 1280]) {
    await capture(page, width);
  }

  await browser.close();
  await server.close();
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
