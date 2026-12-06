import { test, expect } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

type AppApi = {
  __APP_READY__?: boolean;
  __APP_SEEK__?: (u: number) => void;
  __APP_FINALE__?: () => void;
  __APP_STATE__?: () => { progress: number; floor: string; phase: string; vertical: number };
};

test("10-still cinematic regression pack", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForFunction(() => (window as unknown as AppApi).__APP_READY__, {
    timeout: 60_000,
  });

  const outDir = path.resolve("docs/qa");
  fs.mkdirSync(outDir, { recursive: true });
  const tag = testInfo.project.name;
  const shot = async (name: string) => {
    await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(outDir, `${tag}-${name}.png`) });
  };
  const seek = async (u: number) => {
    await page.evaluate((t) => (window as unknown as AppApi).__APP_SEEK__?.(t), u);
    await page.waitForTimeout(180);
  };

  // 1 opening flat-ish (live opening)
  await page.waitForTimeout(350);
  await shot("01-opening");

  // 2 mid tilt during opening
  await page.waitForTimeout(900);
  await shot("02-tilt");

  // Settle into travel, then seek deterministic stills
  await page.waitForTimeout(2200);
  await seek(0.08);
  await shot("03-station");
  await shot("04-guided");
  await shot("05-magenta-route");

  // Find a vertical beat by scanning progress
  let verticalU = 0.45;
  for (let u = 0.2; u <= 0.85; u += 0.025) {
    await seek(u);
    const st = await page.evaluate(() => (window as unknown as AppApi).__APP_STATE__?.());
    if (st && st.vertical > 0.55) {
      verticalU = u;
      break;
    }
  }
  await seek(verticalU);
  await page.waitForTimeout(250);
  await shot("06-vertical");

  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.waitForTimeout(200);
  await shot("07-hud");

  await seek(0.92);
  await shot("08-arrival");

  await page.evaluate(() => (window as unknown as AppApi).__APP_FINALE__?.());
  await page.waitForTimeout(2600);
  await shot("09-explode");

  await page.setViewportSize({ width: 390, height: 844 });
  await seek(0.12);
  await page.waitForTimeout(200);
  await shot("10-mobile");

  const bad = errors.filter(
    (e) => !/ResizeObserver|favicon|swiftshader|ReadPixels|GroupMarker|WebGL/i.test(e),
  );
  expect(bad, bad.join("\n")).toEqual([]);
});
