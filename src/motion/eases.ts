"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";

let registered = false;

export function registerEases() {
  if (registered) return;
  gsap.registerPlugin(CustomEase);
  CustomEase.create("light.out", "M0,0 C0.16,1 0.3,1 1,1");
  CustomEase.create("light.inOut", "M0,0 C0.7,0 0.3,1 1,1");
  CustomEase.create("snap", "M0,0 C0.5,0 0.1,1 1,1");
  registered = true;
}

export const DUR = {
  micro: 0.25,
  ui: 0.6,
  text: 1.1,
  section: 1.6,
  route: 1.4,
} as const;
