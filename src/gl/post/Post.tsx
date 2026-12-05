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
    // God rays only in the finale, low intensity.
    const god = tier.godRays
      ? THREE.MathUtils.smoothstep(0.86, 0.95, p) * 0.35
      : 0;
    godRays.setIntensity(god * sceneRefs.bloomSpike);
    // Chromatic aberration only when scrolling fast; tiny offset.
    const speed = Math.abs(sceneRefs.scrollVelocity);
    const v = speed > 12 ? Math.min(speed * 0.00008, 0.0006) : 0;
    chroma.current.set(v, v);
  });

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <primitive object={fluidFx} />
      <Bloom
        luminanceThreshold={0.8}
        intensity={0.45 * sceneRefs.bloomSpike * tier.bloomScale}
        mipmapBlur
        levels={tier.tier === "high" ? 5 : 4}
      />
      {tier.godRays ? <primitive object={godRays} /> : null}
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={chroma.current}
      />
      <Noise opacity={0.03} premultiply />
      <Vignette eskil={false} offset={0.22} darkness={0.32} />
      <primitive object={transitionFx} />
      {tier.smaa ? <SMAA /> : null}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
