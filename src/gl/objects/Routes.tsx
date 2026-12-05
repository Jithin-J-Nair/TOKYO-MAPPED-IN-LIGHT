"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { loadTokyoCity, type RouteRecord } from "@/geo/loadCity";
import { landmarkById } from "@/geo/landmarks";
import { sceneRefs } from "@/lib/store";

function curveFromRoute(route: RouteRecord, y = 6) {
  const pts = route.points.map(([x, z]) => new THREE.Vector3(x, y, z));
  return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.35);
}

export function Routes() {
  const busRef = useRef<THREE.Mesh>(null);
  const shipRef = useRef<THREE.Mesh>(null);
  const vehicleRef = useRef<THREE.Mesh>(null);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    loadTokyoCity().then((data) => {
      if (!cancelled) setRoutes(data.routes);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const busPath = useMemo(() => {
    const r = routes.find((x) => x.id === "r6"); // Shibuya → Shinjuku
    if (r) return curveFromRoute(r, 8);
    const a = landmarkById("shibuya-crossing")!;
    const b = landmarkById("shinjuku-station")!;
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x, 8, a.z),
      new THREE.Vector3((a.x + b.x) / 2, 8, (a.z + b.z) / 2),
      new THREE.Vector3(b.x, 8, b.z),
    ]);
  }, [routes]);

  const shipPath = useMemo(() => {
    const r = routes.find((x) => x.id === "r2"); // Station → Tower
    if (r) return curveFromRoute(r, 4);
    const a = landmarkById("tokyo-station")!;
    const b = landmarkById("tokyo-tower")!;
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x, 4, a.z),
      new THREE.Vector3((a.x + b.x) / 2, 4, (a.z + b.z) / 2),
      new THREE.Vector3(b.x, 4, b.z),
    ]);
  }, [routes]);

  const trackPath = useMemo(() => {
    const r = routes.find((x) => x.id === "r7"); // Shibuya → Meiji
    if (r) return curveFromRoute(r, 6);
    const a = landmarkById("shibuya-crossing")!;
    const b = landmarkById("meiji-shrine")!;
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x, 6, a.z),
      new THREE.Vector3((a.x + b.x) / 2, 6, (a.z + b.z) / 2),
      new THREE.Vector3(b.x, 6, b.z),
    ]);
  }, [routes]);

  const trailLines = useMemo(() => {
    const mats: THREE.Line[] = [];
    for (const r of routes.slice(0, 6)) {
      const curve = curveFromRoute(r, 3);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
      const mat = new THREE.LineBasicMaterial({
        color: r.id === "r6" || r.id === "r7" ? "#E61428" : "#959FAA",
        transparent: true,
        opacity: 0,
      });
      mats.push(new THREE.Line(geo, mat));
    }
    return mats;
  }, [routes]);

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
    const showTransit = p > 0.26 && p < 0.42;
    const showRally = p > 0.54 && p < 0.72;
    const showMap = sceneRefs.mapMode > 0.2;

    if (busRef.current) {
      busRef.current.visible = showTransit || showMap;
      if (showTransit || showMap) {
        const u = showTransit
          ? THREE.MathUtils.clamp((p - 0.26) / 0.14, 0, 1)
          : (t * 0.03) % 1;
        busPath.getPointAt(u, busRef.current.position);
      }
    }
    if (shipRef.current) {
      shipRef.current.visible = showTransit || showMap;
      if (showTransit || showMap) {
        const u = showTransit
          ? THREE.MathUtils.clamp((p - 0.26) / 0.14 + 0.12, 0, 1)
          : (t * 0.025 + 0.3) % 1;
        shipPath.getPointAt(u, shipRef.current.position);
      }
    }
    if (vehicleRef.current) {
      vehicleRef.current.visible = showRally;
      if (showRally) {
        const u = THREE.MathUtils.clamp((p - 0.54) / 0.16, 0, 1);
        trackPath.getPointAt(u, vehicleRef.current.position);
        vehicleRef.current.position.y = 6 + Math.sin(t * 4) * 0.25;
      }
    }
    rallyLine.visible = showRally;
    (rallyLine.material as THREE.LineBasicMaterial).opacity = showRally
      ? 0.85
      : 0;

    for (const line of trailLines) {
      line.visible = showMap || showTransit;
      (line.material as THREE.LineBasicMaterial).opacity = showMap
        ? 0.35 + sceneRefs.mapMode * 0.35
        : showTransit
          ? 0.25
          : 0;
    }
  });

  return (
    <group>
      <mesh ref={busRef} visible={false}>
        <capsuleGeometry args={[8, 28, 4, 8]} />
        <meshBasicMaterial color="#D9DEE7" />
      </mesh>
      <mesh ref={shipRef} visible={false}>
        <capsuleGeometry args={[10, 36, 4, 8]} />
        <meshBasicMaterial color="#2FCA74" />
      </mesh>
      <mesh ref={vehicleRef} visible={false}>
        <boxGeometry args={[14, 7, 22]} />
        <meshBasicMaterial color="#E61428" />
      </mesh>
      <primitive object={rallyLine} />
      {trailLines.map((line, i) => (
        <primitive key={i} object={line} />
      ))}
    </group>
  );
}
