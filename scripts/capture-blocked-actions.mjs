#!/usr/bin/env node
/**
 * Скриншоты blocked-actions UX: mini-cert, blocked partners, invite exists (390 и 1280).
 */
import { mkdir, copyFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/blocked-actions";
const repoArtifacts = new URL("../artifacts/blocked-actions/", import.meta.url).pathname;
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

async function shot(page, width, name, testId) {
  await page.setViewportSize({ width, height: width <= 420 ? 2400 : 1600 });
  await page.goto(`${base}/dev/blocked-actions-fixture`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  const target = page.getByTestId(testId);
  await target.waitFor({ timeout: 30_000 });
  await target.scrollIntoViewIfNeeded();
  const file = `blocked-actions-${name}-${width}`;
  await target.screenshot({ path: `${outDir}/${file}.png` });
  await copyFile(`${outDir}/${file}.png`, `${repoArtifacts}${file}.png`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await forceLightTheme(page);

  for (const width of [390, 1280]) {
    await shot(page, width, "mini-cert", "fixture-mini-cert-blocks");
    await shot(page, width, "blocked-partners", "fixture-blocked-partners");
    await shot(page, width, "invite-exists", "fixture-invite-already-exists");
  }

  await browser.close();
  console.log(`Saved screenshots to ${outDir} and ${repoArtifacts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
