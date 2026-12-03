#!/usr/bin/env node
/**
 * Screenshots for request-with-terms: form + share block at 390 and 1280.
 * Requires NEXT_PUBLIC_REQUEST_WITH_TERMS_ENABLED=1 on the Next server.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/request-with-terms";
const repoArtifacts = path.join(process.cwd(), "artifacts", "request-with-terms");
const base = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";
const widths = [390, 1280];
const scenes = ["issue-terms", "issue-terms-sent"];

async function mockInviteApis(page) {
  await page.route("**/api/partnership/invite", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        partnershipId: "fixture-partnership-1",
        cabinetUrl: "https://prof.example/partners?terms=fixture-partnership-1",
      }),
    });
  });
  await page.route("**/api/pro/certificate-policy**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        workspace: {
          general: {
            effective: {
              validityDays: 30,
              purchaseLimit: 4,
              minimumPurchaseAmount: null,
              promotionsCompatible: false,
              exclusionsText: null,
            },
          },
        },
      }),
    });
  });
}

async function prepareScene(page, scene) {
  const dialog = page.getByTestId("partner-direct-invite-dialog");
  await dialog.waitFor({ timeout: 30_000 });
  if (scene === "issue-terms") {
    await page.getByTestId("partner-invite-offer-tiles").waitFor({ state: "visible" });
    await page.getByLabel("Процент: Двери").waitFor({ state: "visible" });
    return;
  }
  await page.getByLabel("Процент: Двери").fill("12");
  const flooring = page.getByLabel("Процент: Напольные покрытия");
  if (await flooring.count()) {
    await flooring.fill("8");
  }
  await page.getByRole("button", { name: "Отправить запрос" }).click();
  await page.getByTestId("partner-direct-invite-share").waitFor({ timeout: 15_000 });
}

async function shot(page, name) {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });
  const dialog = page.getByTestId("partner-direct-invite-dialog");
  await dialog.screenshot({ path: path.join(outDir, `${name}.png`) });
  await dialog.screenshot({ path: path.join(repoArtifacts, `${name}.png`) });
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  for (const width of widths) {
    for (const scene of scenes) {
      const page = await browser.newPage();
      await mockInviteApis(page);
      await page.setViewportSize({ width, height: width <= 420 ? 2200 : 1400 });
      await page.goto(`${base}/dev/partner-invite-fixture?scene=issue-terms&theme=light`, {
        waitUntil: "networkidle",
        timeout: 120_000,
      });
      await prepareScene(page, scene);
      const file = `request-with-terms-${scene === "issue-terms" ? "form" : "share"}-${width}`;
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
