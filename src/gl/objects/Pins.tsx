"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { pinFrag, pinVert } from "@/gl/shaders/pins.glsl";
import { POIS } from "@/content/pois";
import { sceneRefs, useSceneStore } from "@/lib/store";

const CAT_INDEX: Record<string, number> = {
  food: 0,
  shop: 1,
  art: 2,
  view: 3,
  transit: 4,
  rest: 5,
  info: 6,
};

export function Pins() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const activePois = useSceneStore((s) => s.activePois);
  const hoveredPoi = useSceneStore((s) => s.hoveredPoi);
  const mapLayer = useSceneStore((s) => s.mapLayer);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: pinVert,
        fragmentShader: pinFrag,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uHoverId: { value: -1 },
          uMapMode: { value: 0 },
          uSignal: { value: new THREE.Color("#E61428") },
          uPaper: { value: new THREE.Color("#ECEDF2") },
          uInk1: { value: new THREE.Color("#0E1014") },
        },
      }),
    [],
  );

  // Readable from high map camera over multi-km ENU scene
  const geo = useMemo(() => new THREE.PlaneGeometry(48, 72), []);

  const layerFilter = (cat: string) => {
    if (mapLayer === "tourism") return ["view", "art", "rest", "info"].includes(cat);
    if (mapLayer === "transit") return ["transit", "info"].includes(cat);
    return ["food", "shop", "view", "art"].includes(cat);
  };

  useEffect(() => {
    if (!meshRef.current) return;
    const mesh = meshRef.current;
    const count = POIS.length;
    const offsets = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const cats = new Float32Array(count);
    const actives = new Float32Array(count);

    POIS.forEach((p, i) => {
      offsets[i * 3] = p.position[0];
      offsets[i * 3 + 1] = 12;
      offsets[i * 3 + 2] = p.position[1];
      scales[i] = layerFilter(p.category) ? 1 : 0.001;
      cats[i] = CAT_INDEX[p.category] ?? 6;
      actives[i] =
        activePois.includes(p.id) || hoveredPoi === p.id ? 1 : 0;
    });

    geo.setAttribute("aOffset", new THREE.InstancedBufferAttribute(offsets, 3));
    geo.setAttribute("aScale", new THREE.InstancedBufferAttribute(scales, 1));
    geo.setAttribute("aCategory", new THREE.InstancedBufferAttribute(cats, 1));
    geo.setAttribute("aActive", new THREE.InstancedBufferAttribute(actives, 1));

    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      m.makeTranslation(POIS[i].position[0], 12, POIS[i].position[1]);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = count;
  }, [activePois, hoveredPoi, mapLayer, geo]);

  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uMapMode.value = sceneRefs.mapMode;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geo, mat, POIS.length]}
      frustumCulled={false}
    />
  );
}
