import { noiseChunk } from "./chunks/noise";

export const cityVert = /* glsl */ `
attribute float aHeight;
attribute float aDistrict;
attribute float aSeed;
attribute float aScale;
attribute vec3 aOffset;

uniform float uReveal;
uniform float uMapMode;
uniform float uTime;

varying vec2 vUv;
varying float vHeight;
varying float vDistrict;
varying float vSeed;
varying float vScale;
varying vec3 vWorldPos;
varying float vReveal;
varying vec3 vLocalNormal;

void main() {
  vUv = uv;
  vHeight = aHeight;
  vDistrict = aDistrict;
  vSeed = aSeed;
  vScale = aScale;
  vLocalNormal = normal;

  float delay = fract(aSeed * 17.13) * 0.55;
  float localReveal = smoothstep(delay, delay + 0.35, uReveal);
  vReveal = localReveal;

  // Geometry is already translated so y∈[0,1] with base at 0 — do not add 0.5 again.
  float h = mix(aHeight, 0.02, uMapMode) * localReveal;
  vec3 transformed = position;
  transformed.x *= aScale;
  transformed.z *= aScale;
  transformed.y = position.y * h;
  transformed += aOffset;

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
varying float vScale;
varying vec3 vWorldPos;
varying float vReveal;
varying vec3 vLocalNormal;

void main() {
  if (vReveal < 0.001) discard;

  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float edgeGlow = smoothstep(0.08, 0.0, edge);

  // Wall faces only (skip roofs / floors).
  float isWall = 1.0 - step(0.55, abs(vLocalNormal.y));

  // World-metre window grid: ~2.5m wide × 3.2m tall cells.
  float faceW = max(vScale, 0.001);
  float faceH = max(vHeight, 0.001);
  vec2 cells = vec2(faceW / 2.5, faceH / 3.2);
  vec2 winUv = vUv * cells;
  vec2 winId = floor(winUv);
  vec2 winFract = fract(winUv);
  // Mullions: dark frame around each cell
  float pane = step(0.12, winFract.x) * step(winFract.x, 0.88)
             * step(0.14, winFract.y) * step(winFract.y, 0.86);
  float lit = step(0.70, hash21(winId + vSeed * 10.0)); // ~30% lit
  float flicker = 0.88 + 0.12 * sin(uTime * (0.7 + hash21(winId) * 0.9) + vSeed * 6.28);
  float windows = pane * lit * flicker * isWall * (1.0 - uMapMode);

  // Roof: matte ink + sparse vents
  float isRoof = step(0.55, vLocalNormal.y);
  float vent = step(0.92, hash21(floor(vUv * vec2(faceW, faceW) / 3.0) + vSeed)) * isRoof;

  vec3 cityCol = mix(uInk2, uPale * 0.22, edgeGlow * 0.45 * isWall);
  cityCol = mix(cityCol, uInk0 * 1.15, isRoof * 0.55);
  cityCol += uMist * vent * 0.12;
  cityCol += uSodium * windows * 0.5;
  cityCol += uPale * windows * 0.22;

  vec3 mapCol = mix(uInk2, uMist * 0.35, edgeGlow);
  mapCol = mix(mapCol, uMist * 0.55, step(0.92, 1.0 - edge));

  vec3 col = mix(cityCol, mapCol, uMapMode);

  float fres = pow(1.0 - abs(normalize(vWorldPos).y * 0.35 + vUv.y * 0.5), 2.0);
  col += uPale * fres * 0.05 * (1.0 - uMapMode) * isWall;

  float fog = smoothstep(20.0, 900.0, length(vWorldPos.xz) + vWorldPos.y * 0.4);
  col = mix(col, uInk0, fog * 0.85);

  if (vDistrict > 3.5 && vDistrict < 4.5) {
    col = mix(col, uSignal * 0.35 + col, 0.12 * (1.0 - uMapMode));
  }

  gl_FragColor = vec4(col, 1.0);
}
`;
