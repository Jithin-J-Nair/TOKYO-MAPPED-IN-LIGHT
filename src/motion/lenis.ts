"use client";

import gsap from "gsap";
import Lenis from "lenis";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let lenis: Lenis | null = null;
let tickerFn: ((time: number) => void) | null = null;

export function getLenis() {
  return lenis;
}

export function createLenis(wrapper?: HTMLElement | null) {
  if (typeof window === "undefined") return null;
  if (lenis) return lenis;

  gsap.registerPlugin(ScrollTrigger);

  lenis = new Lenis({
    wrapper: wrapper ?? undefined,
    smoothWheel: true,
    syncTouch: false,
  });

  lenis.on("scroll", ScrollTrigger.update);

  tickerFn = (time: number) => {
    lenis?.raf(time * 1000);
  };
  gsap.ticker.add(tickerFn);
  gsap.ticker.lagSmoothing(0);

  return lenis;
}

export function destroyLenis() {
  if (tickerFn) gsap.ticker.remove(tickerFn);
  tickerFn = null;
  lenis?.destroy();
  lenis = null;
}

export function lockScroll() {
  lenis?.stop();
}

export function unlockScroll() {
  lenis?.start();
}
