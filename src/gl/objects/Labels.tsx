"use client";

import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { LANDMARKS } from "@/geo/landmarks";
import { sceneRefs } from "@/lib/store";

const LABEL_IDS = [
  "shibuya-crossing",
  "shinjuku-station",
  "tokyo-tower",
  "tokyo-station",
  "ginza",
  "roppongi-hills",
  "akihabara",
  "meiji-shrine",
  "tokyo-skytree",
  "asakusa",
] as const;

export function Labels() {
  const group = useRef<THREE.Group>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const items = useMemo(
    () =>
      LABEL_IDS.map((id) => {
        const lm = LANDMARKS.find((l) => l.id === id)!;
        return {
          id: lm.id,
          ja: lm.nameJa,
          en: lm.nameEn,
          pos: [lm.x, Math.min(220, Math.max(40, lm.heightM * 0.35 + 30)), lm.z] as const,
        };
      }),
    [],
  );

  useFrame(({ camera }) => {
    if (!group.current) return;
    const ranked: { i: number; d: number }[] = [];
    items.forEach((d, i) => {
      tmp.set(d.pos[0], d.pos[1], d.pos[2]);
      ranked.push({ i, d: camera.position.distanceTo(tmp) });
    });
    ranked.sort((a, b) => a.d - b.d);
    const visible = new Set(ranked.slice(0, 7).map((x) => x.i));
    group.current.children.forEach((child, i) => {
      const show =
        visible.has(i) &&
        sceneRefs.mapMode < 0.9 &&
        sceneRefs.progress > 0.02 &&
        sceneRefs.progress < 0.96;
      child.visible = show;
      child.quaternion.copy(camera.quaternion);
    });
  });

  return (
    <group ref={group}>
      {items.map((d) => (
        <group key={d.id} position={[d.pos[0], d.pos[1], d.pos[2]]}>
          <Text
            position={[0, 10, 0]}
            fontSize={28}
            color="#ECEDF2"
            anchorX="center"
            anchorY="middle"
            fillOpacity={0.92}
            outlineWidth={0.04}
            outlineColor="#07080B"
            maxWidth={220}
          >
            {d.ja}
          </Text>
          <Text
            position={[0, -18, 0]}
            fontSize={16}
            color="#D9DEE7"
            anchorX="center"
            anchorY="middle"
            fillOpacity={0.8}
            outlineWidth={0.03}
            outlineColor="#07080B"
            maxWidth={260}
          >
            {d.en}
          </Text>
        </group>
      ))}
    </group>
  );
}
