import { noiseChunk } from "./chunks/noise";

export const particleSimFrag = /* glsl */ `
precision highp float;
${noiseChunk}

uniform sampler2D uPositions;
uniform sampler2D uVelocities;
uniform sampler2D uTargets;
uniform sampler2D uFluidVelocity;
uniform float uTime;
uniform float uDelta;
uniform float uMorph;
uniform float uCurlAmp;
uniform float uFluidStrength;
uniform vec2 uPointer;
uniform float uHasFluid;

varying vec2 vUv;

void main() {
  vec4 pos = texture2D(uPositions, vUv);
  vec4 vel = texture2D(uVelocities, vUv);
  vec4 target = texture2D(uTargets, vUv);

  float delay = fract(target.w);
  float m = smoothstep(delay, delay + 0.25, uMorph);

  vec3 toTarget = mix(pos.xyz, target.xyz, 0.0);
  // spring toward morph target
  vec3 desired = mix(pos.xyz, target.xyz, m);
  vec3 spring = (desired - pos.xyz) * 2.4;

  vec3 curl = curlNoise(pos.xyz * 0.015 + vec3(0.0, uTime * 0.05, 0.0)) * uCurlAmp;

  vec3 fluid = vec3(0.0);
  if (uHasFluid > 0.5) {
    vec2 fuv = pos.xz * 0.0008 + 0.5;
    vec3 fsample = texture2D(uFluidVelocity, clamp(fuv, 0.0, 1.0)).xyz;
    fluid = fsample * uFluidStrength;
  }

  vel.xyz = vel.xyz * 0.92 + (spring + curl + fluid) * uDelta;
  pos.xyz += vel.xyz;

  gl_FragColor = vec4(pos.xyz, pos.w);
}
`;

export const particleVelFrag = /* glsl */ `
precision highp float;

uniform sampler2D uPositions;
uniform sampler2D uVelocities;
uniform sampler2D uTargets;
uniform float uMorph;
uniform float uDelta;

varying vec2 vUv;

void main() {
  vec4 pos = texture2D(uPositions, vUv);
  vec4 vel = texture2D(uVelocities, vUv);
  vec4 target = texture2D(uTargets, vUv);
  float delay = fract(target.w);
  float m = smoothstep(delay, delay + 0.25, uMorph);
  vec3 desired = mix(pos.xyz, target.xyz, m);
  vec3 spring = (desired - pos.xyz) * 2.4;
  vel.xyz = vel.xyz * 0.92 + spring * uDelta;
  gl_FragColor = vec4(vel.xyz, 1.0);
}
`;

export const particleRenderVert = /* glsl */ `
uniform sampler2D uPositions;
uniform float uSize;
uniform float uPixelRatio;
attribute vec2 aUv;

varying float vHeight;
varying float vActive;

void main() {
  vec4 pos = texture2D(uPositions, aUv);
  vHeight = pos.y;
  vActive = pos.w;
  vec4 mv = modelViewMatrix * vec4(pos.xyz, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPixelRatio * (300.0 / -mv.z);
  gl_PointSize = clamp(gl_PointSize, 1.0, 48.0);
}
`;

export const particleRenderFrag = /* glsl */ `
precision highp float;

uniform vec3 uPale;
uniform vec3 uSodium;
uniform vec3 uSignal;
uniform float uActiveBoost;

varying float vHeight;
varying float vActive;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float alpha = smoothstep(0.5, 0.12, d);
  if (alpha < 0.01) discard;

  float h = clamp(vHeight / 220.0, 0.0, 1.0);
  vec3 col = mix(uPale, uSodium, h * 0.65);
  col = mix(col, uSignal, vActive * uActiveBoost);

  gl_FragColor = vec4(col, alpha * 0.85);
}
`;

export const quadVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
