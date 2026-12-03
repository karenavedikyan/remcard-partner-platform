#!/usr/bin/env node
/**
 * Скриншоты вкладки «Нас рекомендуют» / колонка Подробности:
 * 390 и 1280, light/dark, список и карточки (+ контроль «Мы рекомендуем»).
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const outDir = "/opt/cursor/artifacts/incoming-details-view";
const repoArtifacts = path.join(repoRoot, "artifacts", "incoming-details-view");
const baseUrl = "http://127.0.0.1:5211";

const themes = ["light", "dark"];
const widths = [390, 1280];
const scenes = [
  { id: "incoming-list", hash: "#/incoming-list", ready: "partner-row-terms-block" },
  { id: "incoming-cards", hash: "#/incoming-cards", ready: "partner-row-terms-block" },
  { id: "outgoing-list", hash: "#/outgoing-list", ready: "partner-row-terms-block" },
  { id: "outgoing-cards", hash: "#/outgoing-cards", ready: "partner-row-terms-block" },
];

async function startHarness() {
  const server = await createServer({
    configFile: path.join(repoRoot, "scripts/incoming-details-visual-harness/vite.config.ts"),
  });
  await server.listen(5211, "127.0.0.1");
  return server;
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
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Harness server did not start at ${url}`);
}

async function forceTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.setAttribute("data-theme", t);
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
  const server = await startHarness();
  await waitForServer(baseUrl);
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of widths) {
      for (const theme of themes) {
        for (const scene of scenes) {
          const page = await browser.newPage();
          await page.setViewportSize({ width, height: width <= 420 ? 1600 : 1000 });
          await page.goto(`${baseUrl}/${scene.hash}`, { waitUntil: "networkidle", timeout: 120_000 });
          await forceTheme(page, theme);
          const terms = page.locator(`[data-testid="${scene.ready}"]:visible`).first();
          await terms.waitFor({ state: "visible", timeout: 30_000 });
          await terms.locator('[data-testid="partner-row-category-rate"]').first().waitFor({
            state: "visible",
            timeout: 10_000,
          });
          const file = `${scene.id}-${theme}-${width}`;
          await shot(page, file);
          await page.close();
          console.log(`saved ${file}.png`);
        }
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
