export const noiseChunk = /* glsl */ `
float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

vec3 curlNoise(vec3 p) {
  const float e = 0.1;
  vec3 dx = vec3(e, 0.0, 0.0);
  vec3 dy = vec3(0.0, e, 0.0);
  vec3 dz = vec3(0.0, 0.0, e);
  float x = valueNoise(p.zy + dy.zy) - valueNoise(p.zy - dy.zy)
          - (valueNoise(p.yx + dz.yx) - valueNoise(p.yx - dz.yx));
  float y = valueNoise(p.xz + dz.xz) - valueNoise(p.xz - dz.xz)
          - (valueNoise(p.zx + dx.zx) - valueNoise(p.zx - dx.zx));
  float z = valueNoise(p.yx + dx.yx) - valueNoise(p.yx - dx.yx)
          - (valueNoise(p.xy + dy.xy) - valueNoise(p.xy - dy.xy));
  return normalize(vec3(x, y, z) / (2.0 * e) + 0.0001);
}
`;
