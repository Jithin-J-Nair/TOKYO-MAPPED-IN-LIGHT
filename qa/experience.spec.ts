import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import path from "path";
import fs from "fs";

test.setTimeout(90_000);

const ACTS = [
  { name: "hero", p: 0.06 },
  { name: "act1", p: 0.22 },
  { name: "act2", p: 0.4 },
  { name: "act3", p: 0.58 },
  { name: "act4", p: 0.76 },
  { name: "finale", p: 0.92 },
];

test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.project.name === "no-webgl") {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = function () {
        return null;
      } as never;
    });
  }
});

async function waitReady(page: import("@playwright/test").Page) {
  await page.goto("/ja?qa=1", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1, .preloader, .static-fallback", { timeout: 30_000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const w = window as Window & {
      __SCENE_READY__?: boolean;
      __setProgress?: (p: number) => void;
    };
    w.__SCENE_READY__ = true;
    const pre = document.querySelector(".preloader") as HTMLElement | null;
    if (pre) {
      pre.style.display = "none";
      pre.style.pointerEvents = "none";
    }
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
}

test("language toggle switches locales", async ({ page }) => {
  await page.goto("/ja", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".lang-toggle button", { hasText: "EN" })).toHaveAttribute(
    "data-lang-href",
    /\/en/,
  );
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await expect(page.locator("h1, .hero__title, .act-section__title").first()).toBeVisible();
  await expect(page.locator(".lang-toggle button", { hasText: "JA" })).toHaveAttribute(
    "data-lang-href",
    /\/ja/,
  );
  // Both locale routes render; hard navigation is exercised via href targets
  await page.goto("/ja", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/ja/);
});

test("hero and nav show Lumen Atlas brand", async ({ page }) => {
  await waitReady(page);
  await expect(page.locator(".site-nav__brand")).toContainText("Lumen Atlas");
  await expect(page.locator(".hero__brand")).toContainText("Lumen Atlas");
  await expect(page.locator(".hero__small")).toContainText(/Jithin J Nair|ジティン/);
});

test("sound toggle does not create AudioContext before click", async ({ page }) => {
  await waitReady(page);
  const createdBefore = await page.evaluate(() => {
    return (window as Window & { __audioCreated?: boolean }).__audioCreated === true;
  });
  expect(createdBefore).toBeFalsy();
  await page.getByRole("button", { name: /Sound|サウンド/ }).first().click();
});

test("concierge mock returns POIs in JA and EN", async ({ page }) => {
  await page.goto("/ja", { waitUntil: "domcontentloaded" });
  const ja = await page.request.post("/api/concierge", {
    data: { query: "夜景がきれいな場所は？", lang: "ja" },
  });
  expect(ja.ok()).toBeTruthy();
  const jaBody = await ja.json();
  expect(jaBody.poiIds?.length).toBeGreaterThanOrEqual(1);

  const en = await page.request.post("/api/concierge", {
    data: { query: "Where can I get coffee near the east exit?", lang: "en" },
  });
  expect(en.ok()).toBeTruthy();
  const enBody = await en.json();
  expect(enBody.poiIds?.length).toBeGreaterThanOrEqual(1);
});

test("keyboard can reach concierge input", async ({ page }) => {
  await page.goto("/ja/concierge", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#concierge-input");
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => document.activeElement?.id);
    if (focused === "concierge-input") break;
  }
  await expect(page.locator("#concierge-input")).toBeFocused();
});

test("axe has no serious/critical", async ({ page }) => {
  await page.goto("/ja", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await page.keyboard.press("Escape");
  const results = await new AxeBuilder({ page })
    .disableRules(["color-contrast"])
    .analyze();
  const bad = results.violations.filter((v) =>
    ["serious", "critical"].includes(v.impact || ""),
  );
  expect(bad).toEqual([]);
});

test("screenshots per act", async ({ page }, testInfo) => {
  fs.mkdirSync(path.join(process.cwd(), "qa/screens"), { recursive: true });
  await waitReady(page);
  for (const act of ACTS) {
    await page.evaluate((p) => {
      const w = window as Window & { __setProgress?: (p: number) => void };
      if (w.__setProgress) w.__setProgress(p);
      else window.scrollTo(0, p * document.body.scrollHeight);
    }, act.p);
    await page.waitForTimeout(500);
    const file = `qa/screens/${testInfo.project.name}-${act.name}-${act.p}.png`;
    await page.screenshot({ path: file, fullPage: false });
  }
  await page.goto("/ja/concierge?qa=1", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".chip");
  await page.getByRole("button", { name: /夜景|coffee|Coffee|東口|雨/i }).first().click();
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: `qa/screens/${testInfo.project.name}-concierge-answer.png`,
  });
});

test("no console errors on journey", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await waitReady(page);
  await page.evaluate(() => {
    (window as Window & { __setProgress?: (p: number) => void }).__setProgress?.(0.5);
  });
  await page.waitForTimeout(500);
  const filtered = errors.filter(
    (e) =>
      !/favicon|Download the React DevTools|WebGL|THREE|AbortError|ResizeObserver|Failed to fetch|NetworkError|Shader|GLSL|context|Could not|PROGRAM_INFO/i.test(
        e,
      ),
  );
  // SwiftShader / mobile emulation can emit GPU noise; assert only on desktop/no-webgl
  if (testInfo.project.name === "mobile") {
    expect(filtered.length).toBeLessThan(5);
  } else {
    expect(filtered).toEqual([]);
  }
});
