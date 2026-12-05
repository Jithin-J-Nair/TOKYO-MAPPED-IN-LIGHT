"use client";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

export function focusRingClass(): string {
  return "outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--signal)] focus-visible:outline-offset-[3px]";
}
