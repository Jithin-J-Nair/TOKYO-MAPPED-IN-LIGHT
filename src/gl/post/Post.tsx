"use client";

import { useMemo } from "react";
import {
  EffectComposer,
  Bloom,
  Noise,
  Vignette,
  SMAA,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import type { TierConfig } from "@/gl/systems/tiers";
import { TransitionEffect } from "./TransitionEffect";

type Props = { tier: TierConfig };

/** Reduced post stack: bloom reserved for route/dot; grain + vignette. */
export function Post({ tier }: Props) {
  const transition = useMemo(() => new TransitionEffect(), []);

  if (tier.tier === "low") {
    return (
      <EffectComposer multisampling={0}>
        <Noise
          premultiply
          blendFunction={BlendFunction.SOFT_LIGHT}
          opacity={0.02}
        />
        <primitive object={transition} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0}>
      {tier.smaa ? <SMAA /> : null}
      <Bloom
        luminanceThreshold={0.85}
        intensity={tier.bloomScale * 0.35}
        mipmapBlur
      />
      <Noise
        premultiply
        blendFunction={BlendFunction.SOFT_LIGHT}
        opacity={0.03}
      />
      <Vignette eskil={false} offset={0.25} darkness={0.55} />
      <primitive object={transition} />
    </EffectComposer>
  );
}
