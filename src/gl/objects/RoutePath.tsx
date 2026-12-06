"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { findLevelChangePoint, type GraphNode } from "@/lib/routeSteps";
import { sceneRefs } from "@/lib/store";

type GraphJson = {
  nodes: GraphNode[];
  edges: [number, number, number, number, number][];
};

type LevelsJson = {
  routes: {
    A: { path: number[]; measuredMetres: number };
    B: { path: number[]; measuredMetres: number };
  };
};

function buildCurve(nodes: GraphJson["nodes"], path: number[]) {
  const pts = path.map(
    (i) => new THREE.Vector3(nodes[i][1], nodes[i][2] + 0.15, nodes[i][3]),
  );
  if (pts.length < 2) return null;
  return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.25);
}

export function RoutePath() {
  const [data, setData] = useState<{
    graph: GraphJson;
    levels: LevelsJson;
  } | null>(null);
  const dot = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const verticalA = useRef<THREE.Mesh>(null);
  const verticalB = useRef<THREE.Mesh>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/data/station/graph.json").then((r) => r.json()),
      fetch("/data/station/levels.json").then((r) => r.json()),
    ]).then(([graph, levels]) => {
      if (!cancelled) setData({ graph, levels });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const curves = useMemo(() => {
    if (!data) return null;
    return {
      A: buildCurve(data.graph.nodes, data.levels.routes.A.path),
      B: buildCurve(data.graph.nodes, data.levels.routes.B.path),
    };
  }, [data]);

  const drops = useMemo(() => {
    if (!data) return { A: null, B: null };
    return {
      A: findLevelChangePoint(data.graph.nodes, data.levels.routes.A.path),
      B: findLevelChangePoint(data.graph.nodes, data.levels.routes.B.path),
    };
  }, [data]);

  const tubeA = useMemo(() => {
    if (!curves?.A) return null;
    return new THREE.TubeGeometry(curves.A, 200, 0.6, 6, false);
  }, [curves]);
  const tubeB = useMemo(() => {
    if (!curves?.B) return null;
    return new THREE.TubeGeometry(curves.B, 200, 0.6, 6, false);
  }, [curves]);

  const matA = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.8, 0.12, 0.2),
        transparent: true,
        opacity: 0,
        toneMapped: false,
      }),
    [],
  );
  const matB = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.8, 0.12, 0.2),
        transparent: true,
        opacity: 0,
        toneMapped: false,
      }),
    [],
  );
  const dotMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.2, 0.15, 0.22),
        toneMapped: false,
      }),
    [],
  );
  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.8, 0.12, 0.2),
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  );

  // Priority -1: publish dot pose before Scene's camera sample (priority 0+)
  useFrame(({ clock }) => {
    if (!curves) return;
    const p = sceneRefs.progress;
    const reduced = sceneRefs.reducedMotion;

    const aActive = p >= 0.16 && p < 0.5;
    const bActive = p >= 0.56 && p < 0.88;
    const pull = p >= 0.88;
    const bridge = p >= 0.5 && p < 0.56;

    matA.opacity = aActive ? 0.95 : pull || bridge ? 0.28 : 0;
    matB.opacity = bActive ? 0.95 : pull ? 0.28 : 0;

    let curve = curves.A;
    let u = 0;
    if (aActive && curves.A) {
      u = THREE.MathUtils.clamp((p - 0.16) / 0.34, 0, 1);
      curve = curves.A;
    } else if (bActive && curves.B) {
      u = THREE.MathUtils.clamp((p - 0.56) / 0.32, 0, 1);
      curve = curves.B;
    } else if (pull && curves.B) {
      u = 1;
      curve = curves.B;
    } else if (bridge && curves.A) {
      u = 1;
      curve = curves.A;
    }

    if (curve && dot.current) {
      const show = aActive || bActive || pull || bridge;
      dot.current.visible = show;
      if (ring.current) ring.current.visible = show && !reduced;
      if (show) {
        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u);
        dot.current.position.copy(pt);
        if (ring.current) {
          ring.current.position.copy(pt);
          const pulse = reduced ? 1 : 1 + Math.sin(clock.elapsedTime * 3) * 0.25;
          ring.current.scale.setScalar(pulse);
        }
        const dp = sceneRefs.dotPosition || { x: 0, y: 0, z: 0 };
        dp.x = pt.x;
        dp.y = pt.y;
        dp.z = pt.z;
        sceneRefs.dotPosition = dp;
        const dtan = sceneRefs.dotTangent || { x: 0, y: 0, z: 0 };
        dtan.x = tan.x;
        dtan.y = tan.y;
        dtan.z = tan.z;
        sceneRefs.dotTangent = dtan;
        sceneRefs.dotActive = true;
      } else {
        sceneRefs.dotActive = false;
      }
    }

    if (verticalA.current && drops.A) {
      verticalA.current.position.set(drops.A.x, drops.A.y, drops.A.z);
      verticalA.current.visible = aActive && u > 0.2 && u < 0.75;
    }
    if (verticalB.current && drops.B) {
      verticalB.current.position.set(drops.B.x, drops.B.y, drops.B.z);
      verticalB.current.visible = bActive && u > 0.15 && u < 0.6;
    }
  }, -1);

  useEffect(
    () => () => {
      tubeA?.dispose();
      tubeB?.dispose();
      matA.dispose();
      matB.dispose();
      dotMat.dispose();
      ringMat.dispose();
    },
    [tubeA, tubeB, matA, matB, dotMat, ringMat],
  );

  if (!tubeA || !tubeB) return null;

  return (
    <group>
      <mesh geometry={tubeA} material={matA} />
      <mesh geometry={tubeB} material={matB} />
      {/* You-are-here disc — flat on the floor plane */}
      <mesh ref={dot} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.8, 24]} />
        <primitive object={dotMat} attach="material" />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.1, 1.6, 24]} />
        <primitive object={ringMat} attach="material" />
      </mesh>
      <mesh ref={verticalA} visible={false}>
        <boxGeometry args={[4, 10, 4]} />
        <meshBasicMaterial
          color="#E61428"
          transparent
          opacity={0.08}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={verticalB} visible={false}>
        <boxGeometry args={[4, 10, 4]} />
        <meshBasicMaterial
          color="#E61428"
          transparent
          opacity={0.08}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
