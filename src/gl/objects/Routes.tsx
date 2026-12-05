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

  const busPath = useMemo(
    () =>
      makePath([
        new THREE.Vector3(-200, 4, 200),
        new THREE.Vector3(-50, 4, 80),
        new THREE.Vector3(80, 4, -40),
        new THREE.Vector3(220, 4, -120),
      ]),
    [],
  );
  const shipPath = useMemo(
    () =>
      makePath([
        new THREE.Vector3(400, 2, 400),
        new THREE.Vector3(250, 2, 280),
        new THREE.Vector3(100, 2, 320),
        new THREE.Vector3(-50, 2, 420),
      ]),
    [],
  );
  const trackPath = useMemo(
    () =>
      makePath([
        new THREE.Vector3(-180, 4, -80),
        new THREE.Vector3(-40, 4, -20),
        new THREE.Vector3(60, 4, 40),
        new THREE.Vector3(160, 4, 100),
      ]),
    [],
  );

  const rallyLine = useMemo(() => {
    const pts = trackPath.getPoints(64);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: "#E61428",
      transparent: true,
      opacity: 0,
    });
    return new THREE.Line(geo, mat);
  }, [trackPath]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = sceneRefs.progress;
    const showTransit = p > 0.26 && p < 0.4;
    const showRally = p > 0.54 && p < 0.7;

    if (busRef.current) {
      busRef.current.visible = showTransit;
      if (showTransit) {
        const u = THREE.MathUtils.clamp((p - 0.26) / 0.12, 0, 1);
        busPath.getPointAt(u, busRef.current.position);
        busRef.current.scale.setScalar(1);
      }
    }
    if (shipRef.current) {
      shipRef.current.visible = showTransit;
      if (showTransit) {
        const u = THREE.MathUtils.clamp((p - 0.26) / 0.12 + 0.15, 0, 1);
        shipPath.getPointAt(u, shipRef.current.position);
      }
    }
    if (vehicleRef.current) {
      vehicleRef.current.visible = showRally;
      if (showRally) {
        const u = THREE.MathUtils.clamp((p - 0.54) / 0.16, 0, 1);
        trackPath.getPointAt(u, vehicleRef.current.position);
        vehicleRef.current.position.y = 4 + Math.sin(t * 4) * 0.2;
      }
    }
    rallyLine.visible = showRally;
    (rallyLine.material as THREE.LineBasicMaterial).opacity = showRally ? 0.85 : 0;
  });

  return (
    <group>
      {/* Readable at map camera: ~12–20 unit capsules vs ~10–18 unit blocks */}
      <mesh ref={busRef} visible={false}>
        <capsuleGeometry args={[3.5, 14, 4, 8]} />
        <meshBasicMaterial color="#D9DEE7" />
      </mesh>
      <mesh ref={shipRef} visible={false}>
        <capsuleGeometry args={[4.5, 18, 4, 8]} />
        <meshBasicMaterial color="#2FCA74" />
      </mesh>
      <mesh ref={vehicleRef} visible={false}>
        <boxGeometry args={[6, 3.2, 10]} />
        <meshBasicMaterial color="#E61428" />
      </mesh>
      <primitive object={rallyLine} />
    </group>
  );
}
