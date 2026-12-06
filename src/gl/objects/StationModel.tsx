"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sceneRefs } from "@/lib/store";

type Geom =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] }
  | { type: "LineString"; coordinates: number[][] }
  | { type: "MultiLineString"; coordinates: number[][][] }
  | { type: "Point"; coordinates: number[] };

type Feat = {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: Geom | null;
};

type LevelJson = {
  level: string;
  elevation: number;
  footprint: Feat | null;
  spaces: Feat[];
  openings: Feat[];
  pois: Feat[];
  drawing: Feat[];
};

function ringToShape(ring: number[][]) {
  const shape = new THREE.Shape();
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i];
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  return shape;
}

function polygonShapes(geom: Extract<Geom, { type: "Polygon" | "MultiPolygon" }>): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];
  if (geom.type === "Polygon") {
    shapes.push(ringToShape(geom.coordinates[0]));
  } else if (geom.type === "MultiPolygon") {
    for (const poly of geom.coordinates) shapes.push(ringToShape(poly[0]));
  }
  return shapes;
}

function extrudeShapes(shapes: THREE.Shape[], depth: number, y0: number) {
  const geos: THREE.BufferGeometry[] = [];
  for (const shape of shapes) {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 1,
      steps: 1,
    });
    // ExtrudeGeometry extrudes in +Z of shape space; rotate to Y-up
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    // Fake AO: darker at base via vertex colors
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const span = Math.max(0.001, maxY - minY);
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) - minY) / span;
      const shade = 0.55 + t * 0.45;
      colors[i * 3] = shade;
      colors[i * 3 + 1] = shade;
      colors[i * 3 + 2] = shade;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geos.push(g);
  }
  if (!geos.length) return null;
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  return merged;
}

function buildFootprint(level: LevelJson, thickness = 0.4) {
  if (!level.footprint?.geometry) return null;
  const shapes = polygonShapes(
    level.footprint.geometry as Extract<Geom, { type: "Polygon" | "MultiPolygon" }>,
  );
  return extrudeShapes(shapes, thickness, level.elevation);
}

function buildRooms(level: LevelJson, height = 2.4) {
  const shapes: THREE.Shape[] = [];
  for (const f of level.spaces) {
    const kind = (f.properties as { kind?: string })?.kind;
    if (!f.geometry || kind === "walkway") continue;
    if (kind === "stairs" || kind === "escalator" || kind === "elevator") continue;
    shapes.push(
      ...polygonShapes(f.geometry as Extract<Geom, { type: "Polygon" | "MultiPolygon" }>),
    );
  }
  return extrudeShapes(shapes, height, level.elevation);
}

function buildOutlines(level: LevelJson) {
  const positions: number[] = [];
  const pushLine = (coords: number[][]) => {
    for (let i = 0; i < coords.length - 1; i++) {
      const [x0, z0] = coords[i];
      const [x1, z1] = coords[i + 1];
      positions.push(x0, level.elevation + 0.42, z0, x1, level.elevation + 0.42, z1);
    }
  };
  for (const f of level.drawing) {
    const g = f.geometry;
    if (!g) continue;
    if (g.type === "LineString") pushLine(g.coordinates as number[][]);
    if (g.type === "MultiLineString") {
      for (const line of g.coordinates as number[][][]) pushLine(line);
    }
  }
  if (!positions.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geo;
}

function buildGateCubes(level: LevelJson) {
  const geos: THREE.BufferGeometry[] = [];
  const box = new THREE.BoxGeometry(0.6, 1.0, 0.2);
  for (const f of level.openings) {
    const exitId = (f.properties as { exitId?: string | null })?.exitId;
    if (!exitId || !f.geometry) continue;
    let coords: number[][] = [];
    if (f.geometry.type === "LineString") coords = f.geometry.coordinates as number[][];
    if (f.geometry.type === "MultiLineString")
      coords = (f.geometry.coordinates as number[][][])[0] || [];
    if (coords.length < 2) continue;
    const steps = Math.max(2, Math.min(8, Math.floor(coords.length / 2)));
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const idx = Math.min(coords.length - 2, Math.floor(t * (coords.length - 1)));
      const [x0, z0] = coords[idx];
      const [x1, z1] = coords[Math.min(coords.length - 1, idx + 1)];
      const x = x0 + (x1 - x0) * (t * (coords.length - 1) - idx);
      const z = z0 + (z1 - z0) * (t * (coords.length - 1) - idx);
      const yaw = Math.atan2(z1 - z0, x1 - x0);
      const g = box.clone();
      g.rotateY(-yaw);
      g.translate(x, level.elevation + 0.5, z);
      geos.push(g);
    }
  }
  box.dispose();
  if (!geos.length) return null;
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  return merged;
}

function LevelMeshes({
  data,
  opacityRef,
}: {
  data: LevelJson;
  opacityRef: React.MutableRefObject<number>;
}) {
  const group = useRef<THREE.Group>(null);
  const mats = useMemo(() => {
    // Ink-blue slabs (not pure black) so the plan stays legible on #07080B
    const slab = new THREE.MeshBasicMaterial({
      color: "#1A2438",
      transparent: true,
      opacity: 0.78,
      depthWrite: true,
    });
    const rooms = new THREE.MeshBasicMaterial({
      color: "#121820",
      transparent: true,
      opacity: 0.88,
      vertexColors: true,
      depthWrite: true,
    });
    const lines = new THREE.LineBasicMaterial({
      color: "#D9DEE7",
      transparent: true,
      opacity: 0.7,
    });
    const gates = new THREE.MeshBasicMaterial({
      color: "#E61428",
      transparent: true,
      opacity: 0.95,
    });
    return { slab, rooms, lines, gates };
  }, []);

  const geos = useMemo(() => {
    return {
      slab: buildFootprint(data),
      rooms: buildRooms(data),
      outlines: buildOutlines(data),
      gates: buildGateCubes(data),
    };
  }, [data]);

  useFrame(() => {
    const o = opacityRef.current;
    mats.slab.opacity = 0.55 + o * 0.2;
    mats.rooms.opacity = 0.35 + o * 0.5;
    mats.lines.opacity = 0.2 + o * 0.4;
    mats.gates.opacity = 0.3 + o * 0.6;
    mats.slab.depthWrite = o > 0.15;
    mats.rooms.depthWrite = o > 0.2;
    if (group.current) {
      group.current.visible = o > 0.02;
      const h = sceneRefs.roomHeightScale ?? 1;
      group.current.scale.y = Math.max(0.02, h);
    }
  });

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(geos).forEach((g) => g?.dispose());
    },
    [mats, geos],
  );

  return (
    <group ref={group}>
      {geos.slab ? <mesh geometry={geos.slab} material={mats.slab} /> : null}
      {geos.rooms ? <mesh geometry={geos.rooms} material={mats.rooms} /> : null}
      {geos.outlines ? <lineSegments geometry={geos.outlines} material={mats.lines} /> : null}
      {geos.gates ? <mesh geometry={geos.gates} material={mats.gates} /> : null}
    </group>
  );
}

export function StationModel({ onReady }: { onReady?: () => void }) {
  const [levels, setLevels] = useState<{ G: LevelJson; B1: LevelJson } | null>(null);
  const gOpacity = useRef(1);
  const b1Opacity = useRef(0.35);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/data/station/level-G.json").then((r) => r.json()),
      fetch("/data/station/level-B1.json").then((r) => r.json()),
    ]).then(([G, B1]) => {
      if (cancelled) return;
      setLevels({ G, B1 });
      onReady?.();
    });
    return () => {
      cancelled = true;
    };
  }, [onReady]);

  useFrame(() => {
    gOpacity.current = sceneRefs.levelGOpacity ?? 1;
    b1Opacity.current = sceneRefs.levelB1Opacity ?? 0.35;
  });

  if (!levels) return null;

  return (
    <group>
      <LevelMeshes data={levels.G} opacityRef={gOpacity} />
      <LevelMeshes data={levels.B1} opacityRef={b1Opacity} />
    </group>
  );
}
