import { test, expect } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

test("cinematic journey boots and captures key stills", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForFunction(() => (window as unknown as { __APP_READY__?: boolean }).__APP_READY__, {
    timeout: 60_000,
  });

  const outDir = path.resolve("docs/qa");
  fs.mkdirSync(outDir, { recursive: true });
  const tag = testInfo.project.name;

  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, `${tag}-01-opening.png`) });

  await page.waitForTimeout(2800);
  await page.screenshot({ path: path.join(outDir, `${tag}-02-travel.png`) });

  await page.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, `${tag}-03-paused-route.png`) });

  await page.getByRole("button", { name: "Explore" }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, `${tag}-04-explore.png`) });

  await page.getByRole("button", { name: "Journey" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, `${tag}-05-journey.png`) });

  const bad = errors.filter((e) => !/ResizeObserver|favicon|swiftshader|ReadPixels|GroupMarker/i.test(e));
  expect(bad, bad.join("\n")).toEqual([]);
});
