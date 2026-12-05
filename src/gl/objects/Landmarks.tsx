"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { landmarkById } from "@/geo/landmarks";
import { sceneRefs } from "@/lib/store";

/**
 * Stylized landmark silhouettes at verified WGS84→ENU positions.
 * These are interpretive markers, not surveyed architectural models.
 */
export function Landmarks() {
  const tower = landmarkById("tokyo-tower")!;
  const skytree = landmarkById("tokyo-skytree")!;
  const hills = landmarkById("roppongi-hills")!;
  const station = landmarkById("tokyo-station")!;

  const towerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#E61428",
        transparent: true,
        opacity: 0.72,
      }),
    [],
  );
  const paleMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#D9DEE7",
        transparent: true,
        opacity: 0.55,
      }),
    [],
  );
  const inkMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#959FAA",
        transparent: true,
        opacity: 0.45,
      }),
    [],
  );

  useFrame(() => {
    const reveal = sceneRefs.reveal;
    towerMat.opacity = 0.25 + reveal * 0.5;
    paleMat.opacity = 0.2 + reveal * 0.4;
    inkMat.opacity = 0.15 + reveal * 0.35;
  });

  return (
    <group>
      {/* Tokyo Tower — lattice proxy */}
      <group position={[tower.x, 0, tower.z]}>
        <mesh position={[0, 166, 0]} material={towerMat}>
          <cylinderGeometry args={[18, 42, 333, 4]} />
        </mesh>
        <mesh position={[0, 300, 0]} material={paleMat}>
          <boxGeometry args={[28, 8, 28]} />
        </mesh>
      </group>

      {/* Tokyo Skytree — eastern skyline marker */}
      <group position={[skytree.x, 0, skytree.z]}>
        <mesh position={[0, 317, 0]} material={paleMat}>
          <cylinderGeometry args={[12, 36, 634, 6]} />
        </mesh>
      </group>

      {/* Roppongi Hills Mori Tower proxy */}
      <mesh position={[hills.x, 119, hills.z]} material={inkMat}>
        <boxGeometry args={[55, 238, 55]} />
      </mesh>

      {/* Tokyo Station Marunouchi facade proxy */}
      <mesh position={[station.x, 25, station.z]} material={inkMat}>
        <boxGeometry args={[180, 50, 40]} />
      </mesh>
    </group>
  );
}
