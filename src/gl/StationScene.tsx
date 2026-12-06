"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { FLOOR_META, FLOOR_ORDER, FLOOR_SHAPES, FLOOR_SPACES, FACILITIES, DEMO_ROUTE, type FloorId, type Point2 } from "@/data/station";

function polygonShape(points: Point2[]) {
  const shape = new THREE.Shape();
  points.forEach(([x, z], i) => i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z));
  shape.closePath();
  return shape;
}

function FloorPlate({ floor, active }: { floor: FloorId; active: boolean }) {
  const y = FLOOR_META[floor].y;
  const color = floor === "B1F" ? "#173c46" : floor === "0F" ? "#28333b" : "#293b43";
  const geometries = useMemo(() => FLOOR_SHAPES[floor].map((p) => new THREE.ExtrudeGeometry(polygonShape(p), { depth: 1.2, bevelEnabled: false })), [floor]);
  const edges = useMemo(() => geometries.map((geometry) => new THREE.EdgesGeometry(geometry)), [geometries]);
  const spaceGeometries = useMemo(() => FLOOR_SPACES[floor].map((p) => new THREE.ExtrudeGeometry(polygonShape(p), { depth: 0.35, bevelEnabled: false })), [floor]);
  const spaceEdges = useMemo(() => spaceGeometries.map((geometry) => new THREE.EdgesGeometry(geometry)), [spaceGeometries]);
  return (
    <group position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {geometries.map((geometry, i) => (
        <mesh key={i} geometry={geometry} position={[0, 0, 0]}>
          <meshStandardMaterial color={active ? "#dce8e5" : color} roughness={0.84} metalness={0.04} transparent opacity={active ? 0.92 : 0.36} />
        </mesh>
      ))}
      {spaceGeometries.map((geometry, i) => (
        <mesh key={`space-${i}`} geometry={geometry} position={[0, 0, 1.3]}>
          <meshStandardMaterial color={active ? "#86b8a8" : "#47666a"} roughness={0.92} transparent opacity={active ? 0.58 : 0.24} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {edges.map((geometry, i) => (
        <lineSegments key={`edge-${i}`} geometry={geometry}>
          <lineBasicMaterial color={active ? "#d3a65f" : "#59727a"} transparent opacity={active ? 0.95 : 0.42} />
        </lineSegments>
      ))}
      {spaceEdges.map((geometry, i) => (
        <lineSegments key={`space-edge-${i}`} geometry={geometry} position={[0, 0, 1.7]}>
          <lineBasicMaterial color={active ? "#b3d4c7" : "#72908d"} transparent opacity={active ? 0.62 : 0.22} />
        </lineSegments>
      ))}
    </group>
  );
}

function RouteLine({ floor, active }: { floor: FloorId; active: boolean }) {
  const route = DEMO_ROUTE.find((r) => r.floor === floor)!;
  const points = route.points.map(([x, z]) => new THREE.Vector3(x, FLOOR_META[floor].y + 2.6, z));
  return <Line points={points} color={active ? "#f2b84b" : "#8a9ca0"} lineWidth={active ? 4 : 1.7} transparent opacity={active ? 1 : 0.24} dashed={!active} dashScale={2} />;
}

function PositionPulse({ floor }: { floor: FloorId }) {
  const group = useRef<THREE.Group>(null);
  const sphere = useRef<THREE.Mesh>(null);
  const route = DEMO_ROUTE.find((r) => r.floor === floor)!;
  const curve = useMemo(() => new THREE.CatmullRomCurve3(route.points.map(([x, z]) => new THREE.Vector3(x, FLOOR_META[floor].y + 4, z))), [floor, route]);
  useFrame(({ clock }) => {
    const t = (clock.getElapsedTime() % 12) / 12;
    if (group.current) group.current.position.copy(curve.getPointAt(t));
    if (sphere.current) sphere.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 3) * 0.17);
  });
  return (
    <group ref={group}>
      <mesh ref={sphere}><sphereGeometry args={[3.3, 24, 24]} /><meshBasicMaterial color="#f3b64d" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[5, 5.8, 48]} /><meshBasicMaterial color="#f3b64d" side={THREE.DoubleSide} transparent opacity={0.75} /></mesh>
    </group>
  );
}

function StationModel({ selectedFloor }: { selectedFloor: FloorId }) {
  return (
    <>
      <ambientLight intensity={1.6} />
      <directionalLight position={[240, 300, 180]} intensity={2.2} />
      <directionalLight position={[-180, -120, -100]} intensity={0.65} color="#84b8c2" />
      {FLOOR_ORDER.map((f) => <FloorPlate key={f} floor={f} active={f === selectedFloor} />)}
      {DEMO_ROUTE.map((r) => <RouteLine key={r.floor} floor={r.floor} active={r.floor === selectedFloor} />)}
      {FACILITIES.map((p, i) => (
        <mesh key={i} position={[p.x, FLOOR_META[p.floor].y + 2, p.z]}>
          <cylinderGeometry args={[1.8, 1.8, 3.5, 12]} />
          <meshStandardMaterial color="#75a9a4" emissive="#254f4d" emissiveIntensity={0.5} />
        </mesh>
      ))}
      <PositionPulse floor={selectedFloor} />
      <gridHelper args={[800, 40, "#43545a", "#243238"]} position={[0, -78, 0]} />
      <Text position={[180, 28, -210]} fontSize={13} color="#d8e4df" anchorX="left">TOKYO STATION</Text>
    </>
  );
}

export function StationScene({ selectedFloor }: { selectedFloor: FloorId }) {
  return (
    <Canvas
      camera={{ position: [740, 780, 860], fov: 35, near: 1, far: 3000 }}
      dpr={[1, 1.65]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
      fallback={<div className="webgl-fallback">3D view unavailable — use the floor and route controls below.</div>}
    >
      <StationModel selectedFloor={selectedFloor} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} enablePan minDistance={650} maxDistance={1900} maxPolarAngle={Math.PI / 2.05} />
    </Canvas>
  );
}
