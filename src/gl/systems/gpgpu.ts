"use client";

import * as THREE from "three";
import {
  particleSimFrag,
  particleVelFrag,
  quadVert,
} from "@/gl/shaders/particles.glsl";

export type ParticleTargets = {
  point: Float32Array;
  city: Float32Array;
  map: Float32Array;
  tower: Float32Array;
  constellation: Float32Array;
};

export class GpgpuParticles {
  size: number;
  count: number;
  posA: THREE.WebGLRenderTarget;
  posB: THREE.WebGLRenderTarget;
  velA: THREE.WebGLRenderTarget;
  velB: THREE.WebGLRenderTarget;
  targetsTex: THREE.DataTexture;
  simMat: THREE.ShaderMaterial;
  velMat: THREE.ShaderMaterial;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  mesh: THREE.Mesh;
  flip = false;
  targetData: Float32Array;

  constructor(size: number) {
    this.size = size;
    this.count = size * size;

    const opts: THREE.RenderTargetOptions = {
      type: THREE.FloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.posA = new THREE.WebGLRenderTarget(size, size, opts);
    this.posB = new THREE.WebGLRenderTarget(size, size, opts);
    this.velA = new THREE.WebGLRenderTarget(size, size, opts);
    this.velB = new THREE.WebGLRenderTarget(size, size, opts);

    this.targetData = new Float32Array(this.count * 4);
    this.targetsTex = new THREE.DataTexture(
      this.targetData,
      size,
      size,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    this.targetsTex.needsUpdate = true;

    this.simMat = new THREE.ShaderMaterial({
      vertexShader: quadVert,
      fragmentShader: particleSimFrag,
      uniforms: {
        uPositions: { value: null },
        uVelocities: { value: null },
        uTargets: { value: this.targetsTex },
        uFluidVelocity: { value: null },
        uTime: { value: 0 },
        uDelta: { value: 0.016 },
        uMorph: { value: 0 },
        uCurlAmp: { value: 0.4 },
        uFluidStrength: { value: 8 },
        uPointer: { value: new THREE.Vector2() },
        uHasFluid: { value: 0 },
      },
    });

    this.velMat = new THREE.ShaderMaterial({
      vertexShader: quadVert,
      fragmentShader: particleVelFrag,
      uniforms: {
        uPositions: { value: null },
        uVelocities: { value: null },
        uTargets: { value: this.targetsTex },
        uMorph: { value: 0 },
        uDelta: { value: 0.016 },
      },
    });

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.simMat);
    this.scene.add(this.mesh);
  }

  seedPoint() {
    for (let i = 0; i < this.count; i++) {
      const i4 = i * 4;
      this.targetData[i4] = (Math.random() - 0.5) * 2;
      this.targetData[i4 + 1] = (Math.random() - 0.5) * 2;
      this.targetData[i4 + 2] = (Math.random() - 0.5) * 2;
      this.targetData[i4 + 3] = Math.random();
    }
    this.targetsTex.needsUpdate = true;
    this.blitInitial();
  }

  private blitInitial() {
    // positions start at origin (point)
    const data = new Float32Array(this.count * 4);
    for (let i = 0; i < this.count; i++) {
      data[i * 4 + 3] = 1;
    }
    const tex = new THREE.DataTexture(
      data,
      this.size,
      this.size,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    tex.needsUpdate = true;
    // We'll copy via renderer on first update; store as reference
    (this as unknown as { _initPos: THREE.DataTexture })._initPos = tex;
  }

  setMorphTargets(
    buildings: { positions: Float32Array; heights: Float32Array; count: number },
    pois: { x: number; z: number }[],
  ) {
    const city = new Float32Array(this.count * 4);
    const map = new Float32Array(this.count * 4);
    const tower = new Float32Array(this.count * 4);
    const constellation = new Float32Array(this.count * 4);
    const point = new Float32Array(this.count * 4);

    for (let i = 0; i < this.count; i++) {
      const i4 = i * 4;
      const delay = Math.random();
      point[i4] = (Math.random() - 0.5) * 4;
      point[i4 + 1] = (Math.random() - 0.5) * 4;
      point[i4 + 2] = (Math.random() - 0.5) * 4;
      point[i4 + 3] = delay;

      const bi = i % Math.max(buildings.count, 1);
      const bx = buildings.positions[bi * 3];
      const bz = buildings.positions[bi * 3 + 2];
      const bh = buildings.heights[bi];
      const face = Math.random();
      const y = Math.random() * bh;
      const ox = (Math.random() - 0.5) * 12;
      const oz = (Math.random() - 0.5) * 12;

      city[i4] = bx + ox;
      city[i4 + 1] = y;
      city[i4 + 2] = bz + oz;
      city[i4 + 3] = delay;

      map[i4] = bx + ox * 0.3;
      map[i4 + 1] = 1.5 + Math.random() * 2;
      map[i4 + 2] = bz + oz * 0.3;
      map[i4 + 3] = delay;

      const floor = Math.floor(Math.random() * 8);
      tower[i4] = (Math.random() - 0.5) * 40;
      tower[i4 + 1] = 20 + floor * 18 + Math.random() * 2;
      tower[i4 + 2] = (Math.random() - 0.5) * 40;
      tower[i4 + 3] = delay;

      const poi = pois[i % Math.max(pois.length, 1)] ?? { x: 0, z: 0 };
      const ang = Math.random() * Math.PI * 2;
      const rad = 4 + Math.random() * 18;
      constellation[i4] = poi.x + Math.cos(ang) * rad;
      constellation[i4 + 1] = 8 + Math.random() * 30;
      constellation[i4 + 2] = poi.z + Math.sin(ang) * rad;
      constellation[i4 + 3] = delay;

      void face;
    }

    (this as unknown as { targets: ParticleTargets }).targets = {
      point,
      city,
      map,
      tower,
      constellation,
    };
    this.applyTarget("point");
  }

  applyTarget(name: keyof ParticleTargets) {
    const targets = (this as unknown as { targets?: ParticleTargets }).targets;
    if (!targets) return;
    this.targetData.set(targets[name]);
    this.targetsTex.needsUpdate = true;
  }

  /** Blend between two target buffers into uTargets by morph progress already in sim. */
  setTargetBuffer(name: keyof ParticleTargets) {
    this.applyTarget(name);
  }

  update(
    renderer: THREE.WebGLRenderer,
    dt: number,
    time: number,
    morph: number,
    curlAmp: number,
    fluidTex: THREE.Texture | null,
  ) {
    const init = (this as unknown as { _initPos?: THREE.DataTexture })._initPos;
    if (init) {
      // seed posA once
      const prev = this.mesh.material;
      const copyMat = new THREE.MeshBasicMaterial({ map: init });
      this.mesh.material = copyMat;
      renderer.setRenderTarget(this.posA);
      renderer.render(this.scene, this.camera);
      this.mesh.material = prev;
      copyMat.dispose();
      (this as unknown as { _initPos?: THREE.DataTexture })._initPos = undefined;
    }

    const readPos = this.flip ? this.posB : this.posA;
    const writePos = this.flip ? this.posA : this.posB;
    const readVel = this.flip ? this.velB : this.velA;
    const writeVel = this.flip ? this.velA : this.velB;

    this.velMat.uniforms.uPositions.value = readPos.texture;
    this.velMat.uniforms.uVelocities.value = readVel.texture;
    this.velMat.uniforms.uMorph.value = morph;
    this.velMat.uniforms.uDelta.value = Math.min(dt, 0.05);
    this.mesh.material = this.velMat;
    renderer.setRenderTarget(writeVel);
    renderer.render(this.scene, this.camera);

    this.simMat.uniforms.uPositions.value = readPos.texture;
    this.simMat.uniforms.uVelocities.value = writeVel.texture;
    this.simMat.uniforms.uTime.value = time;
    this.simMat.uniforms.uDelta.value = Math.min(dt, 0.05);
    this.simMat.uniforms.uMorph.value = morph;
    this.simMat.uniforms.uCurlAmp.value = curlAmp;
    this.simMat.uniforms.uFluidVelocity.value = fluidTex;
    this.simMat.uniforms.uHasFluid.value = fluidTex ? 1 : 0;
    this.mesh.material = this.simMat;
    renderer.setRenderTarget(writePos);
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(null);

    this.flip = !this.flip;
  }

  get positionsTexture() {
    return (this.flip ? this.posA : this.posB).texture;
  }

  dispose() {
    this.posA.dispose();
    this.posB.dispose();
    this.velA.dispose();
    this.velB.dispose();
    this.targetsTex.dispose();
    this.simMat.dispose();
    this.velMat.dispose();
    this.mesh.geometry.dispose();
  }
}
