"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { GraphNode } from "@/lib/astar";
import { sceneRefs, useSceneStore } from "@/lib/store";

export function ExploreRoute() {
  const path = useSceneStore((s) => s.explorePath);
  const nodes = useSceneStore((s) => s.exploreNodes);
  const mesh = useRef<THREE.Mesh>(null);

  const tube = useMemo(() => {
    if (!path.length || !nodes.length || path.length < 2) return null;
    const pts = path.map((i) => {
      const n = nodes[i] as GraphNode;
      return new THREE.Vector3(n[1], n[2] + 0.2, n[3]);
    });
    const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.2);
    return new THREE.TubeGeometry(curve, Math.min(240, path.length * 4), 0.55, 6, false);
  }, [path, nodes]);

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.8, 0.12, 0.2),
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      }),
    [],
  );

  useEffect(
    () => () => {
      tube?.dispose();
      mat.dispose();
    },
    [tube, mat],
  );

  useFrame(() => {
    // Keep journey ribbons hidden while exploring
    sceneRefs.dotActive = false;
  });

  if (!tube) return null;
  return <mesh ref={mesh} geometry={tube} material={mat} />;
}
