"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { sceneRefs } from "@/lib/store";

export function Tower() {
  const group = useRef<THREE.Group>(null);
  const routeRef = useRef<THREE.Line>(null);
  const slabs = useMemo(() => Array.from({ length: 8 }, (_, i) => i), []);

  const routeLine = useMemo(() => {
    const pts = [
      new THREE.Vector3(-8, 2 * 18, 0),
      new THREE.Vector3(0, 2 * 18, 6),
      new THREE.Vector3(8, 5 * 18, 0),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({
      color: "#E61428",
      dashSize: 2,
      gapSize: 1.2,
      transparent: true,
      opacity: 0.9,
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    return line;
  }, []);

  useFrame(() => {
    if (!group.current) return;
    const p = sceneRefs.progress;
    const inside =
      THREE.MathUtils.smoothstep(0.4, 0.46, p) *
      (1 - THREE.MathUtils.smoothstep(0.52, 0.56, p));
    group.current.visible = inside > 0.01;
    group.current.children.forEach((child, i) => {
      if (child === routeLine) return;
      const gap = THREE.MathUtils.lerp(0, 18, inside);
      child.position.y = i * gap;
      child.rotation.y = THREE.MathUtils.lerp(0, 0.35, inside);
      child.scale.setScalar(THREE.MathUtils.lerp(0.35, 1, inside));
    });
    routeLine.visible = inside > 0.4;
    (routeLine.material as THREE.LineDashedMaterial).opacity = inside * 0.95;
  });

  return (
    <group ref={group} position={[-3426, 8, -2313]} visible={false}>
      {slabs.map((i) => (
        <group key={i}>
          <mesh matrixAutoUpdate>
            <boxGeometry args={[36, 0.55, 28]} />
            <meshBasicMaterial
              color={i === 2 ? "#E61428" : "#D9DEE7"}
              transparent
              opacity={0.6}
            />
          </mesh>
          {/* Simple plan lines on each slab */}
          <mesh position={[0, 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[30, 22]} />
            <meshBasicMaterial
              color="#959FAA"
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      {/* You-are-here marker on floor 2 */}
      <mesh position={[0, 2 * 18 + 1.2, 0]}>
        <sphereGeometry args={[1.6, 12, 12]} />
        <meshBasicMaterial color="#E61428" />
      </mesh>
      <primitive object={routeLine} ref={routeRef} />
    </group>
  );
}
