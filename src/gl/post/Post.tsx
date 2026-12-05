"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Noise,
  SMAA,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { FluidDistortEffect } from "./FluidDistortEffect";
import { TransitionEffect } from "./TransitionEffect";
import { GodRaysLite } from "./GodRaysLite";
import { sceneRefs, useSceneStore } from "@/lib/store";
import type { TierConfig } from "@/gl/systems/tiers";

type Props = {
  tier: TierConfig;
};

export function Post({ tier }: Props) {
  const fluidFx = useMemo(() => new FluidDistortEffect(), []);
  const transitionFx = useMemo(() => new TransitionEffect(), []);
  const godRays = useMemo(() => new GodRaysLite(), []);
  const transition = useSceneStore((s) => s.transition);
  const chroma = useRef(new THREE.Vector2(0, 0));

  useFrame(({ clock }) => {
    const vel = sceneRefs.fluidVelocity as THREE.Texture | null;
    const dye = sceneRefs.fluidDye as THREE.Texture | null;
    fluidFx.setTextures(vel, dye, tier.fluidSize > 0 && !!vel);
    transitionFx.setProgress(sceneRefs.transition || transition, clock.elapsedTime);
    const p = sceneRefs.progress;
    const god =
      tier.godRays && (p < 0.12 || p > 0.86)
        ? THREE.MathUtils.smoothstep(0.86, 0.95, p) * 0.8 +
          (1 - THREE.MathUtils.smoothstep(0.08, 0.14, p)) * 0.35
        : 0;
    godRays.setIntensity(god * sceneRefs.bloomSpike);
    const v = Math.min(Math.abs(sceneRefs.scrollVelocity) * 0.002, 0.0015);
    chroma.current.set(v, v);
  });

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <primitive object={fluidFx} />
      <Bloom
        luminanceThreshold={0.55}
        intensity={1.2 * sceneRefs.bloomSpike * tier.bloomScale}
        mipmapBlur
        levels={tier.tier === "high" ? 6 : 4}
      />
      {tier.godRays ? <primitive object={godRays} /> : null}
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={chroma.current}
      />
      <Noise opacity={0.04} premultiply />
      <Vignette eskil={false} offset={0.2} darkness={0.35} />
      <primitive object={transitionFx} />
      {tier.smaa ? <SMAA /> : null}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
