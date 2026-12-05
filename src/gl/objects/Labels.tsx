"use client";

import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { sceneRefs } from "@/lib/store";

const DISTRICTS = [
  { name: "Bay", pos: [320, 40, 320] as const },
  { name: "Roppongi", pos: [0, 120, 0] as const },
  { name: "Atlas Tower", pos: [0, 300, 0] as const },
  { name: "Tokyo Tower (stylized)", pos: [280, 240, -320] as const },
  { name: "Azabu", pos: [-280, 60, 40] as const },
  { name: "Akasaka", pos: [40, 80, -280] as const },
];

export function Labels() {
  const group = useRef<THREE.Group>(null);

  useFrame(({ camera }) => {
    if (!group.current) return;
    const items: { i: number; d: number }[] = [];
    DISTRICTS.forEach((d, i) => {
      const dist = camera.position.distanceTo(
        new THREE.Vector3(d.pos[0], d.pos[1], d.pos[2]),
      );
      items.push({ i, d: dist });
    });
    items.sort((a, b) => a.d - b.d);
    const visible = new Set(items.slice(0, 8).map((x) => x.i));
    group.current.children.forEach((child, i) => {
      const show =
        visible.has(i) &&
        sceneRefs.mapMode < 0.85 &&
        sceneRefs.progress > 0.02 &&
        sceneRefs.progress < 0.95;
      child.visible = show;
    });
  });

  return (
    <group ref={group}>
      {DISTRICTS.map((d) => (
        <Text
          key={d.name}
          position={[d.pos[0], d.pos[1], d.pos[2]]}
          fontSize={14}
          color="#ECEDF2"
          anchorX="center"
          anchorY="middle"
          fillOpacity={0.85}
          outlineWidth={0.02}
          outlineColor="#07080B"
        >
          {d.name}
        </Text>
      ))}
    </group>
  );
}
