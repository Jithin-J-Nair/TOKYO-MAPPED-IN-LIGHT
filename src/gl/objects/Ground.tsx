"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { groundFrag, groundVert } from "@/gl/shaders/ground.glsl";
import { sceneRefs } from "@/lib/store";

export function Ground() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: groundVert,
        fragmentShader: groundFrag,
        uniforms: {
          uMapMode: { value: 0 },
          uTime: { value: 0 },
          uInk0: { value: new THREE.Color("#07080B") },
          uInk1: { value: new THREE.Color("#0E1014") },
          uMist: { value: new THREE.Color("#959FAA") },
          uSignal: { value: new THREE.Color("#E61428") },
        },
      }),
    [],
  );

  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uMapMode.value = sceneRefs.mapMode;
  });

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      frustumCulled={false}
      matrixAutoUpdate={false}
      onUpdate={(self) => self.updateMatrix()}
    >
      <planeGeometry args={[14000, 14000, 1, 1]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}
