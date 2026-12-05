"use client";

import { getGPUTier } from "detect-gpu";
import type { GpuTier } from "@/lib/store";

export type TierConfig = {
  tier: GpuTier;
  dpr: number;
  particleSize: number; // texture side: 512, 256, 128, 0
  fluidSize: number;
  bloomScale: number;
  godRays: boolean;
  smaa: boolean;
  maxBuildings: number;
};

export async function detectTier(forceReduced = false): Promise<TierConfig> {
  if (typeof window === "undefined") {
    return tierConfig("mid");
  }

  const reduced =
    forceReduced ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let glOk = true;
  try {
    const canvas = document.createElement("canvas");
    glOk = !!(
      canvas.getContext("webgl2") || canvas.getContext("webgl")
    );
  } catch {
    glOk = false;
  }

  if (!glOk) return tierConfig("static");

  const gpu = await getGPUTier().catch(() => null);
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  let tier: GpuTier = "mid";
  const score = gpu?.tier ?? 2;

  if (score >= 3 && cores >= 8 && mem >= 8 && !coarse) tier = "high";
  else if (score <= 1 || mem <= 2 || cores <= 2) tier = "low";
  else tier = "mid";

  if (coarse && tier === "high") tier = "mid";
  if (reduced && tier === "high") tier = "mid";

  return tierConfig(tier);
}

export function tierConfig(tier: GpuTier): TierConfig {
  switch (tier) {
    case "high":
      return {
        tier,
        dpr: Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 2, 2),
        particleSize: 512,
        fluidSize: 128,
        bloomScale: 1,
        godRays: true,
        smaa: true,
        maxBuildings: 12000,
      };
    case "mid":
      return {
        tier,
        dpr: 1.5,
        particleSize: 192,
        fluidSize: 0, // optional fluid — off on mid for headroom
        bloomScale: 0.5,
        godRays: false,
        smaa: true,
        maxBuildings: 5500,
      };
    case "low":
      return {
        tier,
        dpr: 1.25,
        particleSize: 96,
        fluidSize: 0,
        bloomScale: 0.25,
        godRays: false,
        smaa: false,
        maxBuildings: 2800,
      };
    default:
      return {
        tier: "static",
        dpr: 1,
        particleSize: 0,
        fluidSize: 0,
        bloomScale: 0,
        godRays: false,
        smaa: false,
        maxBuildings: 0,
      };
  }
}

export function stepDownTier(current: GpuTier): GpuTier {
  if (current === "high") return "mid";
  if (current === "mid") return "low";
  if (current === "low") return "static";
  return "static";
}
