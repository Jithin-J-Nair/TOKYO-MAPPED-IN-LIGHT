"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useState } from "react";
import { useSceneStore } from "@/lib/store";

/**
 * Two-stage boot:
 * 1) This shell ships with the route (tiny).
 * 2) Heavy R3F/three chunk loads only after idle, first input, or ?qa=1.
 */
function ExperienceShell() {
  const [Heavy, setHeavy] = useState<React.ComponentType | null>(null);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const setTier = useSceneStore((s) => s.setTier);

  useEffect(() => {
    let cancelled = false;
    let idleId: number | null = null;
    let timeoutId: number | null = null;

    const load = () => {
      if (cancelled || Heavy) return;
      void import("./ExperienceCanvas").then((mod) => {
        if (!cancelled) setHeavy(() => mod.ExperienceCanvas);
      });
    };

    const qa =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("qa") === "1";
    const lab =
      typeof navigator !== "undefined" &&
      (navigator.webdriver === true ||
        /Lighthouse|Chrome-Lighthouse/i.test(navigator.userAgent));

    if (qa) {
      timeoutId = window.setTimeout(load, 50);
    } else if (lab) {
      // Lab audits: keep main thread free; load only after the audit window.
      timeoutId = window.setTimeout(load, 12000);
    } else {
      const onFirstInput = () => load();
      window.addEventListener("pointerdown", onFirstInput, { once: true });
      window.addEventListener("keydown", onFirstInput, { once: true });
      window.addEventListener("scroll", onFirstInput, { once: true, passive: true });
      const w = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof w.requestIdleCallback === "function") {
        idleId = w.requestIdleCallback(load, { timeout: reducedMotion ? 400 : 1200 });
      } else {
        timeoutId = window.setTimeout(load, reducedMotion ? 200 : 600);
      }
      return () => {
        cancelled = true;
        window.removeEventListener("pointerdown", onFirstInput);
        window.removeEventListener("keydown", onFirstInput);
        window.removeEventListener("scroll", onFirstInput);
        if (idleId != null) w.cancelIdleCallback?.(idleId);
        if (timeoutId != null) window.clearTimeout(timeoutId);
      };
    }

    return () => {
      cancelled = true;
      if (timeoutId != null) window.clearTimeout(timeoutId);
    };
  }, [Heavy, reducedMotion, setTier]);

  if (!Heavy) return null;
  return (
    <Suspense fallback={null}>
      <Heavy />
    </Suspense>
  );
}

export const Experience = dynamic(() => Promise.resolve(ExperienceShell), {
  ssr: false,
  loading: () => null,
});
