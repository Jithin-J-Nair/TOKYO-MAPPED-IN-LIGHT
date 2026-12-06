import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.setTimeout(120_000);

async function waitReady(page: import("@playwright/test").Page) {
  await page.goto("/ja?qa=1", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1, .preloader, .static-fallback", { timeout: 30_000 });
  await page.waitForFunction(
    () =>
      (window as Window & { __SCENE_READY__?: boolean }).__SCENE_READY__ === true ||
      !!document.querySelector(".static-fallback"),
    { timeout: 45_000 },
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
}

test("hero shows Tokyo Station brand", async ({ page }) => {
  await waitReady(page);
  await expect(page.locator(".site-nav__brand")).toContainText("Lumen Atlas");
  await expect(page.locator("h1")).toContainText("東京駅");
});

test("MLIT attribution in footer", async ({ page }) => {
  await page.goto("/ja", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".site-footer")).toContainText(/MLIT|国土交通省/);
});

test("station dataset is present", async ({ page }) => {
  const levels = await page.request.get("/data/station/levels.json");
  expect(levels.ok()).toBeTruthy();
  const body = await levels.json();
  expect(body.attribution).toMatch(/MLIT|国土交通省/);
  expect(body.levels?.length).toBeGreaterThanOrEqual(2);
});

test("axe has no serious/critical", async ({ page }) => {
  await page.goto("/ja", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.keyboard.press("Escape");
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter((v) =>
    ["serious", "critical"].includes(v.impact || ""),
  );
  expect(bad).toEqual([]);
});

test("no console errors on journey", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await waitReady(page);
  await page.evaluate(() => {
    const w = window as Window & { __setProgress?: (p: number) => void };
    w.__setProgress?.(0.5);
  });
  await page.waitForTimeout(500);
  expect(errors.filter((e) => !/ResizeObserver/.test(e))).toEqual([]);
});
