"use client";

import * as THREE from "three";
import { quadVert } from "@/gl/shaders/particles.glsl";

const splatFrag = /* glsl */ `
precision highp float;
uniform sampler2D uTarget;
uniform vec2 uPoint;
uniform vec3 uColor;
uniform float uRadius;
uniform float uAspect;
varying vec2 vUv;
void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspect;
  float d = exp(-dot(p, p) / uRadius);
  vec3 base = texture2D(uTarget, vUv).xyz;
  gl_FragColor = vec4(base + uColor * d, 1.0);
}
`;

const advectFrag = /* glsl */ `
precision highp float;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uDt;
uniform float uDissipation;
varying vec2 vUv;
void main() {
  vec2 vel = texture2D(uVelocity, vUv).xy;
  vec2 coord = vUv - uDt * vel * uTexel * 100.0;
  gl_FragColor = uDissipation * texture2D(uSource, coord);
}
`;

const divergenceFrag = /* glsl */ `
precision highp float;
uniform sampler2D uVelocity;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  float L = texture2D(uVelocity, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture2D(uVelocity, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture2D(uVelocity, vUv - vec2(0.0, uTexel.y)).y;
  float T = texture2D(uVelocity, vUv + vec2(0.0, uTexel.y)).y;
  float div = 0.5 * (R - L + T - B);
  gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
}
`;

const pressureFrag = /* glsl */ `
precision highp float;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  float L = texture2D(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture2D(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture2D(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture2D(uPressure, vUv + vec2(0.0, uTexel.y)).x;
  float C = texture2D(uDivergence, vUv).x;
  float pressure = (L + R + B + T - C) * 0.25;
  gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
}
`;

const gradientFrag = /* glsl */ `
precision highp float;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  float L = texture2D(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture2D(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture2D(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture2D(uPressure, vUv + vec2(0.0, uTexel.y)).x;
  vec2 vel = texture2D(uVelocity, vUv).xy;
  vel -= 0.5 * vec2(R - L, T - B);
  gl_FragColor = vec4(vel, 0.0, 1.0);
}
`;

const vorticityFrag = /* glsl */ `
precision highp float;
uniform sampler2D uVelocity;
uniform vec2 uTexel;
uniform float uCurl;
varying vec2 vUv;
void main() {
  vec2 L = texture2D(uVelocity, vUv - vec2(uTexel.x, 0.0)).xy;
  vec2 R = texture2D(uVelocity, vUv + vec2(uTexel.x, 0.0)).xy;
  vec2 B = texture2D(uVelocity, vUv - vec2(0.0, uTexel.y)).xy;
  vec2 T = texture2D(uVelocity, vUv + vec2(0.0, uTexel.y)).xy;
  float vort = R.y - L.y - T.x + B.x;
  vec2 force = vec2(abs(T.x) - abs(B.x), abs(L.y) - abs(R.y));
  float len = length(force) + 0.0001;
  force *= uCurl * vort / len;
  vec2 vel = texture2D(uVelocity, vUv).xy + force * 0.016;
  gl_FragColor = vec4(vel, 0.0, 1.0);
}
`;

function makeRT(size: number) {
  return new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

function makeMat(frag: string, extras: Record<string, THREE.IUniform> = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: quadVert,
    fragmentShader: frag,
    uniforms: {
      uTexel: { value: new THREE.Vector2(1, 1) },
      ...extras,
    },
    depthTest: false,
    depthWrite: false,
  });
}

export class FluidSim {
  size: number;
  velocity: THREE.WebGLRenderTarget;
  velocityTemp: THREE.WebGLRenderTarget;
  dye: THREE.WebGLRenderTarget;
  dyeTemp: THREE.WebGLRenderTarget;
  pressure: THREE.WebGLRenderTarget;
  pressureTemp: THREE.WebGLRenderTarget;
  divergence: THREE.WebGLRenderTarget;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  mesh: THREE.Mesh;
  splatMat: THREE.ShaderMaterial;
  advectMat: THREE.ShaderMaterial;
  divMat: THREE.ShaderMaterial;
  pressureMat: THREE.ShaderMaterial;
  gradMat: THREE.ShaderMaterial;
  vortMat: THREE.ShaderMaterial;
  iterations: number;
  enabled: boolean;

  constructor(size: number, iterations = 20) {
    this.size = size;
    this.iterations = iterations;
    this.enabled = size > 0;
    this.velocity = makeRT(size || 1);
    this.velocityTemp = makeRT(size || 1);
    this.dye = makeRT(size || 1);
    this.dyeTemp = makeRT(size || 1);
    this.pressure = makeRT(size || 1);
    this.pressureTemp = makeRT(size || 1);
    this.divergence = makeRT(size || 1);

    this.splatMat = makeMat(splatFrag, {
      uTarget: { value: null },
      uPoint: { value: new THREE.Vector2() },
      uColor: { value: new THREE.Vector3() },
      uRadius: { value: 0.08 },
      uAspect: { value: 1 },
    });
    this.advectMat = makeMat(advectFrag, {
      uVelocity: { value: null },
      uSource: { value: null },
      uDt: { value: 0.016 },
      uDissipation: { value: 0.98 },
    });
    this.divMat = makeMat(divergenceFrag, { uVelocity: { value: null } });
    this.pressureMat = makeMat(pressureFrag, {
      uPressure: { value: null },
      uDivergence: { value: null },
    });
    this.gradMat = makeMat(gradientFrag, {
      uPressure: { value: null },
      uVelocity: { value: null },
    });
    this.vortMat = makeMat(vorticityFrag, {
      uVelocity: { value: null },
      uCurl: { value: 20 },
    });

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.splatMat);
    this.scene.add(this.mesh);

    const texel = new THREE.Vector2(1 / Math.max(size, 1), 1 / Math.max(size, 1));
    [
      this.splatMat,
      this.advectMat,
      this.divMat,
      this.pressureMat,
      this.gradMat,
      this.vortMat,
    ].forEach((m) => {
      m.uniforms.uTexel.value.copy(texel);
    });
  }

  private blit(
    renderer: THREE.WebGLRenderer,
    target: THREE.WebGLRenderTarget,
    mat: THREE.ShaderMaterial,
  ) {
    this.mesh.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }

  splat(
    renderer: THREE.WebGLRenderer,
    x: number,
    y: number,
    dx: number,
    dy: number,
  ) {
    if (!this.enabled) return;
    this.splatMat.uniforms.uTarget.value = this.velocity.texture;
    this.splatMat.uniforms.uPoint.value.set(x, y);
    this.splatMat.uniforms.uColor.value.set(dx * 10, dy * 10, 0);
    this.splatMat.uniforms.uRadius.value = 0.08;
    this.blit(renderer, this.velocityTemp, this.splatMat);
    this.swapVelocity();

    this.splatMat.uniforms.uTarget.value = this.dye.texture;
    this.splatMat.uniforms.uColor.value.set(0.9, 0.08, 0.16); // signal
    this.splatMat.uniforms.uRadius.value = 0.06;
    this.blit(renderer, this.dyeTemp, this.splatMat);
    this.swapDye();
  }

  private swapVelocity() {
    const t = this.velocity;
    this.velocity = this.velocityTemp;
    this.velocityTemp = t;
  }

  private swapDye() {
    const t = this.dye;
    this.dye = this.dyeTemp;
    this.dyeTemp = t;
  }

  private swapPressure() {
    const t = this.pressure;
    this.pressure = this.pressureTemp;
    this.pressureTemp = t;
  }

  step(renderer: THREE.WebGLRenderer, dt: number) {
    if (!this.enabled) return;

    // vorticity
    this.vortMat.uniforms.uVelocity.value = this.velocity.texture;
    this.blit(renderer, this.velocityTemp, this.vortMat);
    this.swapVelocity();

    // divergence
    this.divMat.uniforms.uVelocity.value = this.velocity.texture;
    this.blit(renderer, this.divergence, this.divMat);

    // clear pressure roughly by dissipating
    this.pressureMat.uniforms.uDivergence.value = this.divergence.texture;
    for (let i = 0; i < this.iterations; i++) {
      this.pressureMat.uniforms.uPressure.value = this.pressure.texture;
      this.blit(renderer, this.pressureTemp, this.pressureMat);
      this.swapPressure();
    }

    // gradient subtract
    this.gradMat.uniforms.uPressure.value = this.pressure.texture;
    this.gradMat.uniforms.uVelocity.value = this.velocity.texture;
    this.blit(renderer, this.velocityTemp, this.gradMat);
    this.swapVelocity();

    // advect velocity
    this.advectMat.uniforms.uVelocity.value = this.velocity.texture;
    this.advectMat.uniforms.uSource.value = this.velocity.texture;
    this.advectMat.uniforms.uDt.value = dt;
    this.advectMat.uniforms.uDissipation.value = 0.98;
    this.blit(renderer, this.velocityTemp, this.advectMat);
    this.swapVelocity();

    // advect dye
    this.advectMat.uniforms.uSource.value = this.dye.texture;
    this.advectMat.uniforms.uDissipation.value = 0.96;
    this.blit(renderer, this.dyeTemp, this.advectMat);
    this.swapDye();

    renderer.setRenderTarget(null);
  }

  get velocityTexture() {
    return this.velocity.texture;
  }

  get dyeTexture() {
    return this.dye.texture;
  }

  dispose() {
    [
      this.velocity,
      this.velocityTemp,
      this.dye,
      this.dyeTemp,
      this.pressure,
      this.pressureTemp,
      this.divergence,
    ].forEach((rt) => rt.dispose());
    [
      this.splatMat,
      this.advectMat,
      this.divMat,
      this.pressureMat,
      this.gradMat,
      this.vortMat,
    ].forEach((m) => m.dispose());
    this.mesh.geometry.dispose();
  }
}
