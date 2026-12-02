#!/usr/bin/env node
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/supplier-card-responsive";
const base = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";

async function shot(page, name) {
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: true });
}

async function assertNoHorizontalScroll(page, label) {
  const overflow = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  if (overflow.sw > overflow.cw + 2) {
    throw new Error(`${label}: horizontal scroll ${overflow.sw} > ${overflow.cw}`);
  }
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

async function capture(page, tag, width) {
  await page.setViewportSize({ width, height: width <= 420 ? 1600 : 1000 });
  await forceLightTheme(page);

  await page.goto(`${base}/dev/partner-suppliers-fixture?view=apply`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.getByTestId("pc-sme-card-section").waitFor({ timeout: 30_000 });
  await assertNoHorizontalScroll(page, `supplier-apply-${tag}`);
  await shot(page, `supplier-apply-${tag}`);

  await page.goto(`${base}/dev/partner-suppliers-fixture`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.getByTestId("pc-suppliers-tab").waitFor({ timeout: 30_000 });
  await assertNoHorizontalScroll(page, `suppliers-list-${tag}`);
  await shot(page, `suppliers-list-${tag}`);

  await page.goto(`${base}/dev/partner-suppliers-fixture?view=catalog`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.getByTestId("pc-sup-list").waitFor({ timeout: 30_000 });
  await assertNoHorizontalScroll(page, `supplier-catalog-${tag}`);
  await shot(page, `supplier-catalog-${tag}`);

  await page.goto(`${base}/dev/admin-suppliers-fixture`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.locator("h1").filter({ hasText: "Поставщики" }).waitFor({ timeout: 30_000 });
  const openBtn = page.getByRole("button", { name: "Открыть" }).first();
  if (await openBtn.count()) {
    await openBtn.click();
    await page.getByTestId("sup-card-admin").waitFor({ timeout: 15_000 });
  }
  await assertNoHorizontalScroll(page, `admin-suppliers-card-${tag}`);
  await shot(page, `admin-suppliers-card-${tag}`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await forceLightTheme(page);
  await capture(page, "390", 390);
  await capture(page, "1280", 1280);
  await browser.close();
  console.log(`Saved screenshots to ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
