"use client";

import { Effect } from "postprocessing";
import * as THREE from "three";

const frag = /* glsl */ `
uniform float uProgress;
uniform float uTime;
uniform vec3 uPale;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float n = hash(uv * 40.0 + uTime);
  float band = smoothstep(0.0, 0.2, uProgress) * smoothstep(1.0, 0.6, uProgress);
  float sweep = smoothstep(uProgress - 0.15, uProgress, uv.x + n * 0.08);
  float dissolve = mix(1.0, 0.0, sweep * step(0.001, uProgress));
  vec3 glow = uPale * band * (1.0 - abs(uv.x - uProgress) * 4.0);
  vec3 col = inputColor.rgb * dissolve + max(glow, vec3(0.0));
  col = mix(col, uPale * 1.4, smoothstep(0.45, 0.55, uProgress) * (1.0 - smoothstep(0.55, 0.7, uProgress)));
  outputColor = vec4(col, inputColor.a);
}
`;

export class TransitionEffect extends Effect {
  constructor() {
    const uniforms = new Map<string, THREE.Uniform>();
    uniforms.set("uProgress", new THREE.Uniform(0));
    uniforms.set("uTime", new THREE.Uniform(0));
    uniforms.set("uPale", new THREE.Uniform(new THREE.Color("#D9DEE7")));
    super("TransitionEffect", frag, { uniforms });
  }

  setProgress(p: number, time: number) {
    this.uniforms.get("uProgress")!.value = p;
    this.uniforms.get("uTime")!.value = time;
  }
}
