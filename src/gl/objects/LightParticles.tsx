"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { GpgpuParticles } from "@/gl/systems/gpgpu";
import {
  particleRenderFrag,
  particleRenderVert,
} from "@/gl/shaders/particles.glsl";
import { sceneRefs } from "@/lib/store";
import type { CityBuffers } from "./City";
import { POIS } from "@/content/pois";

type MorphName = "point" | "city" | "map" | "tower" | "constellation";

type Props = {
  size: number;
  city: CityBuffers | null;
};

function morphForProgress(p: number): MorphName {
  if (p < 0.02) return "point";
  if (p < 0.14) return "city";
  if (p < 0.32) return "map";
  if (p < 0.5) return "tower";
  if (p < 0.68) return "city";
  if (p < 0.86) return "constellation";
  return "city";
}

export function LightParticles({ size, city }: Props) {
  const { gl } = useThree();
  const gpgpu = useRef<GpgpuParticles | null>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const lastMorph = useRef<MorphName>("point");

  const { geo, mat } = useMemo(() => {
    if (size <= 0) return { geo: null, mat: null };
    const gpgpuLocal = new GpgpuParticles(size);
    gpgpuLocal.seedPoint();
    gpgpu.current = gpgpuLocal;

    const geometry = new THREE.BufferGeometry();
    const uvs = new Float32Array(size * size * 2);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        uvs[i * 2] = x / (size - 1);
        uvs[i * 2 + 1] = y / (size - 1);
      }
    }
    geometry.setAttribute("aUv", new THREE.BufferAttribute(uvs, 2));
    // dummy position attr required by three
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(size * size * 3), 3),
    );

    const material = new THREE.ShaderMaterial({
      vertexShader: particleRenderVert,
      fragmentShader: particleRenderFrag,
      uniforms: {
        uPositions: { value: null },
        uSize: { value: 1.6 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uPale: { value: new THREE.Color("#D9DEE7") },
        uSodium: { value: new THREE.Color("#FFB36B") },
        uSignal: { value: new THREE.Color("#E61428") },
        uActiveBoost: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geo: geometry, mat: material };
  }, [size]);

  useEffect(() => {
    if (!city || !gpgpu.current) return;
    gpgpu.current.setMorphTargets(city, POIS.map((p) => ({ x: p.position[0], z: p.position[1] })));
    gpgpu.current.setTargetBuffer("city");
  }, [city]);

  useFrame(({ clock }, dt) => {
    if (!gpgpu.current || !mat || size <= 0) return;
    const morphName = morphForProgress(sceneRefs.progress);
    if (lastMorph.current !== morphName) {
      gpgpu.current.setTargetBuffer(morphName);
      lastMorph.current = morphName;
    }
    const curl =
      sceneRefs.progress > 0.05 && sceneRefs.progress < 0.9
        ? 0.6 + sceneRefs.scrollVelocity * 2
        : 0.15;
    gpgpu.current.update(
      gl,
      dt,
      clock.elapsedTime,
      sceneRefs.morph,
      sceneRefs.reducedMotion ? curl * 0.1 : curl,
      (sceneRefs.fluidVelocity as THREE.Texture | null) ?? null,
    );
    mat.uniforms.uPositions.value = gpgpu.current.positionsTexture;
  });

  useEffect(
    () => () => {
      gpgpu.current?.dispose();
      geo?.dispose();
      mat?.dispose();
    },
    [geo, mat],
  );

  if (!geo || !mat || size <= 0) return null;

  return <points ref={pointsRef} geometry={geo} material={mat} frustumCulled={false} />;
}
