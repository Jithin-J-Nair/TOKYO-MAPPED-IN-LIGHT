"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { sceneRefs } from "@/lib/store";

export function Tower() {
  const group = useRef<THREE.Group>(null);
  const slabs = useMemo(() => Array.from({ length: 8 }, (_, i) => i), []);

  useFrame(() => {
    if (!group.current) return;
    const p = sceneRefs.progress;
    const inside = THREE.MathUtils.smoothstep(0.34, 0.42, p) *
      (1 - THREE.MathUtils.smoothstep(0.48, 0.54, p));
    group.current.visible = inside > 0.01;
    group.current.children.forEach((child, i) => {
      const gap = THREE.MathUtils.lerp(0, 18, inside);
      child.position.y = i * gap;
      child.rotation.y = THREE.MathUtils.lerp(0, 0.44, inside);
      child.scale.setScalar(THREE.MathUtils.lerp(0.2, 1, inside));
    });
  });

  return (
    <group ref={group} position={[0, 20, 0]} visible={false}>
      {slabs.map((i) => (
        <mesh key={i} matrixAutoUpdate>
          <boxGeometry args={[36, 0.6, 28]} />
          <meshBasicMaterial
            color={i === 2 ? "#E61428" : "#D9DEE7"}
            transparent
            opacity={0.55}
          />
        </mesh>
      ))}
    </group>
  );
}
