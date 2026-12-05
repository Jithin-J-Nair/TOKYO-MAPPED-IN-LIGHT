"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { cityFrag, cityVert } from "@/gl/shaders/city.glsl";
import { loadTokyoCity } from "@/geo/loadCity";
import { sceneRefs } from "@/lib/store";

export type CityBuffers = {
  count: number;
  positions: Float32Array;
  heights: Float32Array;
  districts: Float32Array;
  seeds: Float32Array;
  widths: Float32Array;
  depths: Float32Array;
  yaws: Float32Array;
};

type Props = {
  data: CityBuffers | null;
};

export function City({ data }: Props) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: cityVert,
        fragmentShader: cityFrag,
        uniforms: {
          uReveal: { value: 0 },
          uMapMode: { value: 0 },
          uTime: { value: 0 },
          uInk0: { value: new THREE.Color("#07080B") },
          uInk2: { value: new THREE.Color("#212325") },
          uMist: { value: new THREE.Color("#959FAA") },
          uPale: { value: new THREE.Color("#D9DEE7") },
          uSodium: { value: new THREE.Color("#FFB36B") },
          uSignal: { value: new THREE.Color("#E61428") },
        },
      }),
    [],
  );

  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    g.translate(0, 0.5, 0);
    return g;
  }, []);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!data || !meshRef.current) return;
    const mesh = meshRef.current;
    const offsets = new Float32Array(data.count * 3);
    offsets.set(data.positions);

    geo.setAttribute(
      "aOffset",
      new THREE.InstancedBufferAttribute(offsets, 3),
    );
    geo.setAttribute(
      "aWidth",
      new THREE.InstancedBufferAttribute(data.widths, 1),
    );
    geo.setAttribute(
      "aDepth",
      new THREE.InstancedBufferAttribute(data.depths, 1),
    );
    geo.setAttribute(
      "aYaw",
      new THREE.InstancedBufferAttribute(data.yaws, 1),
    );
    geo.setAttribute(
      "aHeight",
      new THREE.InstancedBufferAttribute(data.heights, 1),
    );
    geo.setAttribute(
      "aDistrict",
      new THREE.InstancedBufferAttribute(data.districts, 1),
    );
    geo.setAttribute(
      "aSeed",
      new THREE.InstancedBufferAttribute(data.seeds, 1),
    );

    const m = new THREE.Matrix4();
    for (let i = 0; i < data.count; i++) {
      m.identity();
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.count = data.count;
    setReady(true);
  }, [data, geo]);

  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uReveal.value = sceneRefs.reveal;
    mat.uniforms.uMapMode.value = sceneRefs.mapMode;
  });

  useEffect(() => () => mat.dispose(), [mat]);

  if (!data) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geo, mat, data.count]}
      frustumCulled={false}
      visible={ready}
    />
  );
}

export function useCityWorker(maxBuildings: number) {
  const [data, setData] = useState<CityBuffers | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (maxBuildings <= 0) return;
    let cancelled = false;
    const worker = new Worker(
      new URL("../worker/cityGen.worker.ts", import.meta.url),
    );

    worker.onmessage = (ev: MessageEvent) => {
      if (cancelled) return;
      if (ev.data.type === "progress") {
        setProgress(0.15 + ev.data.progress * 0.35);
      }
      if (ev.data.type === "result") {
        setData({
          count: ev.data.count,
          positions: ev.data.positions,
          heights: ev.data.heights,
          districts: ev.data.districts,
          seeds: ev.data.seeds,
          widths: ev.data.widths,
          depths: ev.data.depths,
          yaws: ev.data.yaws,
        });
        setProgress(0.55);
      }
    };

    setProgress(0.05);
    loadTokyoCity()
      .then((dataset) => {
        if (cancelled) return;
        setProgress(0.15);
        worker.postMessage({
          type: "generate",
          buildings: dataset.buildings,
          maxBuildings,
        });
      })
      .catch(() => {
        if (!cancelled) setProgress(0);
      });

    return () => {
      cancelled = true;
      worker.terminate();
    };
  }, [maxBuildings]);

  return { data, progress };
}
