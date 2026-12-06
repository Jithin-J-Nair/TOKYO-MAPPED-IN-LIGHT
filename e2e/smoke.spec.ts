import { test, expect } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

test("boots without console errors and captures stills", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForFunction(() => (window as unknown as { __APP_READY__?: boolean }).__APP_READY__, {
    timeout: 60_000,
  });
  await page.waitForTimeout(1500);

  const outDir = path.resolve("docs/qa");
  fs.mkdirSync(outDir, { recursive: true });
  const tag = testInfo.project.name;
  await page.screenshot({ path: path.join(outDir, `${tag}-title.png`) });

  await page.getByRole("button", { name: "Play" }).click();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: path.join(outDir, `${tag}-route.png`) });

  await page.getByRole("button", { name: "Walk" }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, `${tag}-walk.png`) });

  await page.getByRole("button", { name: "Overview" }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, `${tag}-overview.png`) });

  const bad = errors.filter((e) => !/ResizeObserver|favicon/i.test(e));
  expect(bad, bad.join("\n")).toEqual([]);
});
