import { test, expect } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

test("boots explorer with visible station and no console errors", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForFunction(() => (window as unknown as { __APP_READY__?: boolean }).__APP_READY__, {
    timeout: 60_000,
  });
  await page.waitForTimeout(1200);

  const outDir = path.resolve("docs/qa");
  fs.mkdirSync(outDir, { recursive: true });
  const tag = testInfo.project.name;
  await page.screenshot({ path: path.join(outDir, `${tag}-explore.png`) });

  await page.getByRole("button", { name: "Whole station" }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, `${tag}-overview.png`) });

  await page.getByRole("button", { name: "Floor ↓" }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, `${tag}-floor-down.png`) });

  await page.getByRole("button", { name: "Route" }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, `${tag}-route.png`) });

  const bad = errors.filter((e) => !/ResizeObserver|favicon|swiftshader|ReadPixels|GroupMarker/i.test(e));
  expect(bad, bad.join("\n")).toEqual([]);
});
