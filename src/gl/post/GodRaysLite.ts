"use client";

import { Effect } from "postprocessing";
import * as THREE from "three";

const frag = /* glsl */ `
uniform vec2 uCenter;
uniform float uIntensity;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 dir = uCenter - uv;
  vec3 acc = inputColor.rgb;
  float decay = 0.92;
  float weight = 0.08 * uIntensity;
  vec2 pos = uv;
  for (int i = 0; i < 12; i++) {
    pos += dir * 0.04;
    acc += texture2D(inputBuffer, pos).rgb * weight;
    weight *= decay;
  }
  outputColor = vec4(acc, inputColor.a);
}
`;

export class GodRaysLite extends Effect {
  constructor() {
    const uniforms = new Map<string, THREE.Uniform>();
    uniforms.set("uCenter", new THREE.Uniform(new THREE.Vector2(0.5, 0.72)));
    uniforms.set("uIntensity", new THREE.Uniform(0));
    super("GodRaysLite", frag, { uniforms });
  }

  setIntensity(v: number) {
    this.uniforms.get("uIntensity")!.value = v;
  }
}
