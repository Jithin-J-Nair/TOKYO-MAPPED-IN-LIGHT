"use client";

import { Effect } from "postprocessing";
import * as THREE from "three";

const frag = /* glsl */ `
uniform sampler2D uFluidVelocity;
uniform sampler2D uFluidDye;
uniform float uStrength;
uniform float uHasFluid;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (uHasFluid < 0.5) {
    vec2 ripple = (texture2D(uFluidVelocity, uv).rg - 0.5) * uStrength * 0.5;
    vec4 color = texture2D(inputBuffer, uv + ripple);
    outputColor = color;
    return;
  }
  vec2 vel = texture2D(uFluidVelocity, uv).xy;
  vec2 offset = vel * uStrength * 0.015;
  vec4 color = texture2D(inputBuffer, uv + offset);
  vec3 dye = texture2D(uFluidDye, uv).rgb;
  color.rgb += dye * 0.12;
  outputColor = color;
}
`;

export class FluidDistortEffect extends Effect {
  constructor() {
    const uniforms = new Map<string, THREE.Uniform>();
    uniforms.set("uFluidVelocity", new THREE.Uniform(null));
    uniforms.set("uFluidDye", new THREE.Uniform(null));
    uniforms.set("uStrength", new THREE.Uniform(1));
    uniforms.set("uHasFluid", new THREE.Uniform(0));
    super("FluidDistortEffect", frag, { uniforms });
  }

  setTextures(velocity: THREE.Texture | null, dye: THREE.Texture | null, has: boolean) {
    this.uniforms.get("uFluidVelocity")!.value = velocity;
    this.uniforms.get("uFluidDye")!.value = dye;
    this.uniforms.get("uHasFluid")!.value = has ? 1 : 0;
  }
}
