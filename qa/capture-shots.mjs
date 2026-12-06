#!/usr/bin/env node
/**
 * Capture journey + explore stills for qa/screens (milestone 8).
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("qa/screens");
fs.mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { name: "desktop-00-plan", p: 0.0 },
  { name: "desktop-01-plan-mid", p: 0.04 },
  { name: "desktop-02-tilt", p: 0.12 },
  { name: "desktop-03-route-a-early", p: 0.25 },
  { name: "desktop-04-route-a-mid", p: 0.4 },
  { name: "desktop-05-bridge", p: 0.53 },
  { name: "desktop-06-route-b", p: 0.65 },
  { name: "desktop-07-route-b-late", p: 0.8 },
  { name: "desktop-08-pullout", p: 0.95 },
];

async function waitReady(page) {
  await page.goto("http://127.0.0.1:3100/ja?qa=1", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForFunction(
    () =>
      window.__SCENE_READY__ === true ||
      !!document.querySelector(".static-fallback"),
    { timeout: 60_000 },
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
}

async function run() {
  const browser = await chromium.launch({
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await desktop.newPage();
  await waitReady(page);

  for (const shot of SHOTS) {
    await page.evaluate((p) => window.__setProgress?.(p), shot.p);
    await page.waitForTimeout(700);
    await page.screenshot({
      path: path.join(OUT, `${shot.name}.png`),
      fullPage: false,
    });
    console.log("wrote", shot.name);
  }

  await page.goto("http://127.0.0.1:3100/ja/explore?qa=1", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(2500);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  await page.screenshot({
    path: path.join(OUT, "desktop-09-explore.png"),
    fullPage: false,
  });
  console.log("wrote desktop-09-explore");

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const mpage = await mobile.newPage();
  await waitReady(mpage);
  for (const p of [0.04, 0.25, 0.65]) {
    await mpage.evaluate((v) => window.__setProgress?.(v), p);
    await mpage.waitForTimeout(700);
    await mpage.screenshot({
      path: path.join(OUT, `mobile-${String(p).replace(".", "")}.png`),
      fullPage: false,
    });
  }
  console.log("wrote mobile shots");
  await browser.close();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
