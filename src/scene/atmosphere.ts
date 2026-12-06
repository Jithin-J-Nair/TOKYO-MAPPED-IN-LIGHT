import * as THREE from "three";

/** Soft gallery gradient dome — high-key, not neon, not flat fill. */
export function createAtmosphere() {
  const uniforms = {
    uTop: { value: new THREE.Color(0xcfc8be) },
    uHorizon: { value: new THREE.Color(0xe8e2d8) },
    uGround: { value: new THREE.Color(0xddd6cc) },
    uTime: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform float uTime;
      varying vec3 vWorld;
      void main() {
        vec3 d = normalize(vWorld);
        float h = d.y * 0.5 + 0.5;
        vec3 col = mix(uGround, uHorizon, smoothstep(0.0, 0.45, h));
        col = mix(col, uTop, smoothstep(0.45, 1.0, h));
        // slow breath — presence, not noise spam
        float breathe = 0.01 * sin(uTime * 0.15 + d.x * 2.0);
        col += breathe;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

export function filmFloorMaterial() {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
    uniforms: {
      uOpacity: { value: 0.9 },
      uXray: { value: 0 },
      uEdge: { value: 0.55 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vColor;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vColor = color;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uXray;
      uniform float uEdge;
      varying vec3 vColor;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 v = normalize(vViewDir);
        float ndv = abs(dot(n, v));
        float fres = pow(1.0 - ndv, 2.2);
        // gallery key from above-front
        float lit = 0.72 + 0.28 * max(dot(n, normalize(vec3(0.25, 0.9, 0.2))), 0.0);
        vec3 ivory = vColor * lit;
        vec3 graphite = vec3(0.22, 0.21, 0.19);
        vec3 col = mix(ivory, graphite, fres * uEdge * 0.55);
        float a = mix(uOpacity, 0.05 + fres * 0.25, uXray);
        if (a < 0.02) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
}
