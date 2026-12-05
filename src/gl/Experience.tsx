"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { detectTier, stepDownTier, type TierConfig } from "./systems/tiers";
import { Scene } from "./Scene";
import { useSceneStore } from "@/lib/store";

function ExperienceInner() {
  const [tierCfg, setTierCfg] = useState<TierConfig | null>(null);
  const setTier = useSceneStore((s) => s.setTier);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const tier = useSceneStore((s) => s.tier);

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
        pointerEvents: "none",
      }}
      dpr={[1, tierCfg.dpr]}
      gl={{
        antialias: false,
        powerPreference: "high-performance",
        alpha: false,
      }}
      camera={{ position: [0, 620, 900], fov: 45, near: 0.5, far: 4000 }}
      frameloop="always"
      aria-hidden
    >
      <Suspense fallback={null}>
        <PerformanceMonitor
          onDecline={() => {
            const next = stepDownTier(tier);
            // Never fully drop to static mid-session — keep a WebGL path
            if (next === "static") return;
            setTier(next);
            setTierCfg((c) =>
              c
                ? {
                    ...c,
                    tier: next,
                    dpr: next === "low" ? 1.25 : next === "mid" ? 1.5 : c.dpr,
                    particleSize:
                      next === "low" ? 128 : next === "mid" ? 256 : c.particleSize,
                    fluidSize: next === "low" ? 0 : next === "mid" ? 64 : c.fluidSize,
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

export const Experience = dynamic(() => Promise.resolve(ExperienceInner), {
  ssr: false,
  loading: () => null,
});
