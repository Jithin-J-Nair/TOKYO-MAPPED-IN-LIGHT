import { noiseChunk } from "./chunks/noise";

export const groundVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const groundFrag = /* glsl */ `
precision highp float;
${noiseChunk}

uniform float uMapMode;
uniform float uTime;
uniform vec3 uInk0;
uniform vec3 uInk1;
uniform vec3 uMist;
uniform vec3 uSignal;

varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vec2 p = vWorldPos.xz * 0.002;
  float n = valueNoise(p * 3.0);
  float grid = abs(fract(vWorldPos.x * 0.01) - 0.5) * abs(fract(vWorldPos.z * 0.01) - 0.5);
  grid = smoothstep(0.22, 0.0, grid);

  // Fake wet asphalt: dark base + subtle fresnel sheen via view-independent fake
  vec3 asphalt = mix(uInk0, uInk1, 0.35 + n * 0.2);
  asphalt += uMist * grid * 0.08 * uMapMode;

  // Origin is Tokyo Station; western building mass centers near (-3400, -700).
  vec2 westCore = vWorldPos.xz - vec2(-3400.0, -700.0);
  float vignette = smoothstep(7000.0, 400.0, length(westCore));
  asphalt = mix(uInk0, asphalt, vignette);

  // faint signal pulse over western corridor in map mode
  float pulse = exp(-length(westCore) * 0.00045) * uMapMode * (0.5 + 0.5 * sin(uTime));
  asphalt = mix(asphalt, uSignal * 0.25, pulse * 0.15);

  gl_FragColor = vec4(asphalt, 1.0);
}
`;
