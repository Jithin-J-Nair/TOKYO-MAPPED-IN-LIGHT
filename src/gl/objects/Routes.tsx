"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { sceneRefs } from "@/lib/store";

function makePath(points: THREE.Vector3[]) {
  return new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.5);
}

export function Routes() {
  const busRef = useRef<THREE.Mesh>(null);
  const shipRef = useRef<THREE.Mesh>(null);
  const vehicleRef = useRef<THREE.Mesh>(null);
  const rallyRef = useRef<THREE.Line>(null);

  const busPath = useMemo(
    () =>
      makePath([
        new THREE.Vector3(-200, 2, 200),
        new THREE.Vector3(-50, 2, 80),
        new THREE.Vector3(80, 2, -40),
        new THREE.Vector3(220, 2, -120),
      ]),
    [],
  );
  const shipPath = useMemo(
    () =>
      makePath([
        new THREE.Vector3(400, 1, 400),
        new THREE.Vector3(250, 1, 280),
        new THREE.Vector3(100, 1, 320),
        new THREE.Vector3(-50, 1, 420),
      ]),
    [],
  );
  const rallyPath = useMemo(
    () =>
      makePath([
        new THREE.Vector3(-5, 3, 12),
        new THREE.Vector3(-20, 3, 30),
        new THREE.Vector3(15, 3, 40),
        new THREE.Vector3(42, 3, 18),
        new THREE.Vector3(0, 3, 0),
      ]),
    [],
  );
  const trackPath = useMemo(
    () =>
      makePath([
        new THREE.Vector3(-180, 2, -80),
        new THREE.Vector3(-40, 2, -20),
        new THREE.Vector3(60, 2, 40),
        new THREE.Vector3(160, 2, 100),
      ]),
    [],
  );

  const rallyLine = useMemo(() => {
    const pts = rallyPath.getPoints(64);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: "#E61428",
      transparent: true,
      opacity: 0,
    });
    return new THREE.Line(geo, mat);
  }, [rallyPath]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = sceneRefs.progress;
    const showTransit = p > 0.24 && p < 0.34;
    const showRally = p > 0.5 && p < 0.7;

    if (busRef.current) {
      busRef.current.visible = showTransit;
      if (showTransit) {
        const u = ((p - 0.26) / 0.06) % 1;
        busPath.getPointAt(THREE.MathUtils.clamp(u, 0, 1), busRef.current.position);
      }
    }
    if (shipRef.current) {
      shipRef.current.visible = showTransit;
      if (showTransit) {
        const u = ((p - 0.26) / 0.06 + 0.3) % 1;
        shipPath.getPointAt(THREE.MathUtils.clamp(u, 0, 1), shipRef.current.position);
      }
    }
    if (vehicleRef.current) {
      vehicleRef.current.visible = showRally;
      if (showRally) {
        const u = (p - 0.5) / 0.18;
        trackPath.getPointAt(THREE.MathUtils.clamp(u, 0, 1), vehicleRef.current.position);
        vehicleRef.current.position.y = 3 + Math.sin(t * 4) * 0.2;
      }
    }
    rallyLine.visible = showRally;
    (rallyLine.material as THREE.LineBasicMaterial).opacity = showRally ? 0.85 : 0;
  });

  return (
    <group>
      <mesh ref={busRef} visible={false}>
        <capsuleGeometry args={[1.2, 4, 4, 8]} />
        <meshBasicMaterial color="#D9DEE7" />
      </mesh>
      <mesh ref={shipRef} visible={false}>
        <capsuleGeometry args={[1.6, 6, 4, 8]} />
        <meshBasicMaterial color="#2FCA74" />
      </mesh>
      <mesh ref={vehicleRef} visible={false}>
        <boxGeometry args={[2.2, 1.2, 3.5]} />
        <meshBasicMaterial color="#E61428" />
      </mesh>
      <primitive object={rallyLine} ref={rallyRef} />
    </group>
  );
}
