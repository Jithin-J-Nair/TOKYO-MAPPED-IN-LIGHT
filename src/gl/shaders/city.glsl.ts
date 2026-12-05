import { noiseChunk } from "./chunks/noise";

export const cityVert = /* glsl */ `
attribute float aHeight;
attribute float aDistrict;
attribute float aSeed;
attribute vec3 aOffset;

uniform float uReveal;
uniform float uMapMode;
uniform float uTime;

varying vec2 vUv;
varying float vHeight;
varying float vDistrict;
varying float vSeed;
varying vec3 vWorldPos;
varying float vReveal;

void main() {
  vUv = uv;
  vHeight = aHeight;
  vDistrict = aDistrict;
  vSeed = aSeed;

  float delay = fract(aSeed * 17.13) * 0.55;
  float localReveal = smoothstep(delay, delay + 0.35, uReveal);
  vReveal = localReveal;

  float h = mix(aHeight, 0.02, uMapMode) * localReveal;
  vec3 transformed = position;
  transformed.y = (position.y + 0.5) * h;
  transformed.xz += aOffset.xz;

  vec4 world = modelMatrix * vec4(transformed, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const cityFrag = /* glsl */ `
precision highp float;
${noiseChunk}

uniform float uMapMode;
uniform float uTime;
uniform vec3 uInk0;
uniform vec3 uInk2;
uniform vec3 uMist;
uniform vec3 uPale;
uniform vec3 uSodium;
uniform vec3 uSignal;

varying vec2 vUv;
varying float vHeight;
varying float vDistrict;
varying float vSeed;
varying vec3 vWorldPos;
varying float vReveal;

void main() {
  if (vReveal < 0.001) discard;

  // Edge glow via UV distance to face borders
  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float edgeGlow = smoothstep(0.08, 0.0, edge);

  // Window grid
  vec2 winUv = vec2(vUv.x * 8.0, vUv.y * max(vHeight, 0.5) * 3.0);
  vec2 winId = floor(winUv);
  float winMask = step(0.18, fract(winUv.x)) * step(0.22, fract(winUv.y));
  float lit = step(0.70, hash21(winId + vSeed * 10.0));
  float flicker = 0.85 + 0.15 * sin(uTime * (1.5 + hash21(winId)) + vSeed * 6.28);
  float windows = winMask * lit * flicker * (1.0 - uMapMode);

  vec3 cityCol = mix(uInk2, uPale * 0.35, edgeGlow * 0.65);
  cityCol += uSodium * windows * 0.55;
  cityCol += uPale * windows * 0.25;

  // Map mode cartographic look
  vec3 mapCol = mix(uInk2, uMist * 0.35, edgeGlow);
  mapCol = mix(mapCol, uMist * 0.55, step(0.92, 1.0 - edge));

  vec3 col = mix(cityCol, mapCol, uMapMode);

  // Fresnel-ish rim
  float fres = pow(1.0 - abs(normalize(vWorldPos).y * 0.35 + vUv.y * 0.5), 2.0);
  col += uPale * fres * 0.08 * (1.0 - uMapMode);

  // Height fog toward void
  float fog = smoothstep(20.0, 900.0, length(vWorldPos.xz) + vWorldPos.y * 0.4);
  col = mix(col, uInk0, fog * 0.85);

  // District accent — Core (4) subtly warmer
  if (vDistrict > 3.5 && vDistrict < 4.5) {
    col = mix(col, uSignal * 0.35 + col, 0.12 * (1.0 - uMapMode));
  }

  gl_FragColor = vec4(col, 1.0);
}
`;
