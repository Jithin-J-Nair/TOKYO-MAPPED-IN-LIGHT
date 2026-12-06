"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { detectTier, stepDownTier, type TierConfig } from "./systems/tiers";
import { Scene } from "./Scene";
import { useSceneStore } from "@/lib/store";

export function ExperienceCanvas() {
  const [tierCfg, setTierCfg] = useState<TierConfig | null>(null);
  const setTier = useSceneStore((s) => s.setTier);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const tier = useSceneStore((s) => s.tier);
  const route = useSceneStore((s) => s.route);
  const exploring = route === "explore";

  useEffect(() => {
    let cancelled = false;
    detectTier(reducedMotion).then((cfg) => {
      if (cancelled) return;
      setTierCfg(cfg);
      setTier(cfg.tier);
    });
    return () => {
      cancelled = true;
    };
  }, [reducedMotion, setTier]);

  if (!tierCfg || tierCfg.tier === "static") {
    return null;
  }

  return (
    <Canvas
      className="experience-canvas"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: exploring ? "auto" : "none",
      }}
      dpr={[1, tierCfg.dpr]}
      gl={{
        antialias: false,
        powerPreference: "high-performance",
        alpha: false,
      }}
      camera={{
        position: exploring ? [40, 260, 90] : [0, 900, 0.1],
        fov: exploring ? 32 : 18,
        near: 0.5,
        far: 5000,
      }}
      frameloop="always"
      aria-hidden
    >
      <Suspense fallback={null}>
        <PerformanceMonitor
          onDecline={() => {
            const next = stepDownTier(tier);
            if (next === "static") return;
            setTier(next);
            setTierCfg((c) =>
              c
                ? {
                    ...c,
                    tier: next,
                    dpr: next === "low" ? 1.25 : next === "mid" ? 1.5 : c.dpr,
                    particleSize:
                      next === "low" ? 96 : next === "mid" ? 192 : c.particleSize,
                    fluidSize: next === "low" ? 0 : next === "mid" ? 0 : c.fluidSize,
                    bloomScale: next === "low" ? 0.25 : next === "mid" ? 0.5 : c.bloomScale,
                    godRays: next === "high",
                  }
                : c,
            );
          }}
        >
          <Scene tier={tierCfg} />
        </PerformanceMonitor>
      </Suspense>
    </Canvas>
  );
}
