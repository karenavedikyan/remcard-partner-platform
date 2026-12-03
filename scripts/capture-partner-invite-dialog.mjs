#!/usr/bin/env node
/**
 * Скриншоты окна приглашения: 390/1280, light/dark,
 * receive / issue / error / restrictions / sent.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const outDir = "/opt/cursor/artifacts/partner-invite-dialog";
const repoArtifacts = path.join(process.cwd(), "artifacts", "partner-invite-dialog");
const base = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3000";
const themes = ["light", "dark"];
const widths = [390, 1280];
const scenes = process.env.CAPTURE_SCENES
  ? process.env.CAPTURE_SCENES.split(",").map((s) => s.trim()).filter(Boolean)
  : ["receive", "issue", "error", "restrictions", "sent"];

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
        cabinetUrl: "https://prof.example/partners?tab=incoming",
      }),
    });
  });
  await page.route("**/api/**/certificate-policy**", async (route) => {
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
              promotionsCompatible: true,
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

  if (scene === "restrictions") {
    await page.getByTestId("partner-invite-restrictions").locator("summary").click();
    await page.getByLabel("Покупка от, ₽").waitFor({ state: "visible" });
  }

  if (scene === "error") {
    for (const name of ["Двери: Исключить", "Напольные покрытия: Исключить"]) {
      const box = page.getByRole("checkbox", { name });
      if (await box.count()) {
        await box.check();
      }
    }
    await page.getByRole("button", { name: "Отправить запрос" }).click();
    await page.getByTestId("partner-invite-error").waitFor({ timeout: 10_000 });
  }

  if (scene === "sent") {
    await page.getByRole("button", { name: "Отправить запрос" }).click();
    await page.getByTestId("partner-direct-invite-share").waitFor({ timeout: 10_000 });
    await page.getByTestId("partner-direct-invite-share-text").waitFor({ state: "visible" });
  }
}

async function shot(page, name) {
  await mkdir(outDir, { recursive: true });
  await mkdir(repoArtifacts, { recursive: true });
  const file = `${name}.png`;
  const dialog = page.getByTestId("partner-direct-invite-dialog");
  await dialog.screenshot({ path: path.join(outDir, file) });
  await dialog.screenshot({ path: path.join(repoArtifacts, file) });
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  for (const width of widths) {
    for (const theme of themes) {
      for (const scene of scenes) {
        const page = await browser.newPage();
        await forceTheme(page, theme);
        await mockInviteApis(page);
        await page.setViewportSize({ width, height: width <= 420 ? 1800 : 1200 });
        const fixtureScene = scene === "sent" ? "receive" : scene;
        await page.goto(`${base}/dev/partner-invite-fixture?scene=${fixtureScene}&theme=${theme}`, {
          waitUntil: "networkidle",
          timeout: 120_000,
        });
        await page.evaluate((t) => {
          document.documentElement.setAttribute("data-theme", t);
        }, theme);
        await prepareScene(page, scene);
        const file = `invite-${scene}-${theme}-${width}`;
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
