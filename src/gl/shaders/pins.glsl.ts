export const pinVert = /* glsl */ `
attribute vec3 aOffset;
attribute float aScale;
attribute float aCategory;
attribute float aActive;

uniform float uTime;
uniform float uHoverId;
uniform float uMapMode;

varying vec2 vUv;
varying float vCategory;
varying float vActive;
varying float vHover;

void main() {
  vUv = uv;
  vCategory = aCategory;
  vActive = aActive;
  vHover = aActive; // per-instance active + hover handled via aActive

  float pop = mix(1.0, 1.35, aActive);
  vec3 transformed = position * aScale * pop;
  // pin stands upright; lift slightly when map mode
  transformed.y += 2.0 + mix(0.0, 4.0, uMapMode) + aActive * 2.0;
  transformed += aOffset;

  vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
  gl_Position = projectionMatrix * mv;
}
`;

export const pinFrag = /* glsl */ `
precision highp float;

uniform vec3 uSignal;
uniform vec3 uPaper;
uniform vec3 uInk1;
uniform float uTime;

varying vec2 vUv;
varying float vCategory;
varying float vActive;

// SDF pin: teardrop + head circle
float sdCircle(vec2 p, float r) { return length(p) - r; }

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  // pin body
  float head = sdCircle(p - vec2(0.0, 0.25), 0.42);
  vec2 q = p - vec2(0.0, -0.15);
  float tip = max(abs(q.x * 1.4) + q.y * 0.9, -0.55 - q.y);
  float pin = min(head, tip);
  float frame = smoothstep(0.02, -0.01, pin);
  float hole = smoothstep(0.02, -0.01, sdCircle(p - vec2(0.0, 0.28), 0.16));
  float alpha = frame * (1.0 - hole * 0.85);
  if (alpha < 0.02) discard;

  vec3 col = mix(uInk1, uSignal, 0.75 + 0.25 * vActive);
  // category tint in the hole
  vec3 icon = uPaper;
  if (vCategory < 0.5) icon = vec3(1.0, 0.75, 0.45); // food
  else if (vCategory < 1.5) icon = vec3(0.7, 0.85, 1.0);
  else if (vCategory < 2.5) icon = vec3(0.9, 0.7, 1.0);
  else if (vCategory < 3.5) icon = vec3(1.0, 0.85, 0.5);
  else if (vCategory < 4.5) icon = vec3(0.5, 0.95, 0.7);
  else icon = vec3(0.8, 0.85, 0.9);

  col = mix(col, icon, hole * 0.9);
  col = mix(col, uSignal, vActive * 0.35);

  gl_FragColor = vec4(col, alpha);
}
`;
