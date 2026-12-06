import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { loadChunk } from "./loadChunk";
import type { NavNode } from "@/nav/astar";

export type Manifest = {
  attribution: string;
  floorHeight: number;
  chunks: {
    id: string;
    floor: string;
    ordinal: number;
    y: number;
    file: string;
  }[];
  bbox: { minX: number; maxX: number; minZ: number; maxZ: number };
};

export type Poi = {
  id: string;
  kind: string;
  category: string;
  name: string | null;
  floor: string;
  ordinal: number;
  x: number;
  y: number;
  z: number;
};

const ROUTE = 0xe91e63;
const YOU = 0x4285f4;

export class StationWorld {
  readonly group = new THREE.Group();
  readonly floors = new Map<string, THREE.Group>();
  routeLine: Line2 | null = null;
  routeMat: LineMaterial | null = null;
  userDot: THREE.Mesh;
  userRing: THREE.Mesh;
  explode = 0;
  focusOrdinal: number | null = null;
  private verticals = new THREE.Group();
  private ringPhase = 0;

  constructor() {
    // Flat diagram lighting — almost no shading drama
    this.group.add(new THREE.AmbientLight(0xffffff, 1));

    const dotMat = new THREE.MeshBasicMaterial({ color: YOU });
    this.userDot = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 20), dotMat);
    this.userDot.renderOrder = 10;
    this.userRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.25, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.userRing.rotation.x = -Math.PI / 2;
    this.userRing.renderOrder = 11;
    (this.userDot.material as THREE.MeshBasicMaterial).depthTest = true;
    this.group.add(this.userDot, this.userRing, this.verticals);
  }

  async load(manifest: Manifest) {
    for (const chunk of manifest.chunks) {
      const geo = await loadChunk(`/data/${chunk.file}`);
      const mat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 30),
        new THREE.LineBasicMaterial({ color: 0x6a6a6a, transparent: true, opacity: 0.55 }),
      );
      const g = new THREE.Group();
      g.add(mesh, edges);
      g.userData = { floor: chunk.floor, ordinal: chunk.ordinal, y: chunk.y };
      this.floors.set(chunk.floor, g);
      this.group.add(g);
    }
  }

  setRoute(nodes: NavNode[], path: number[], resolution: THREE.Vector2) {
    if (this.routeLine) {
      this.group.remove(this.routeLine);
      this.routeLine.geometry.dispose();
      this.routeMat?.dispose();
      this.routeLine = null;
    }
    while (this.verticals.children.length) {
      const c = this.verticals.children[0];
      this.verticals.remove(c);
      const mesh = c as THREE.Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }

    if (path.length < 2) return;
    const positions: number[] = [];
    for (const i of path) {
      const n = nodes[i];
      positions.push(n.x, n.y + 0.25, n.z);
    }
    const geo = new LineGeometry();
    geo.setPositions(positions);
    this.routeMat = new LineMaterial({
      color: ROUTE,
      linewidth: 6,
      transparent: true,
      opacity: 0.98,
      worldUnits: false,
    });
    this.routeMat.resolution.copy(resolution);
    this.routeLine = new Line2(geo, this.routeMat);
    this.group.add(this.routeLine);

    // Magenta waterfall planes on level changes
    for (let i = 1; i < path.length; i++) {
      const a = nodes[path[i - 1]];
      const b = nodes[path[i]];
      if (Math.abs(a.ordinal - b.ordinal) < 0.05) continue;
      const mid = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.2, (a.z + b.z) / 2);
      const h = Math.abs(a.y - b.y) + 1.5;
      const len = Math.hypot(a.x - b.x, a.z - b.z) + 1.2;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.max(2.5, len * 0.35), h),
        new THREE.MeshBasicMaterial({
          color: ROUTE,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      plane.position.copy(mid);
      plane.lookAt(b.x, mid.y, b.z);
      this.verticals.add(plane);
    }
  }

  setUserAt(x: number, y: number, z: number, dt = 0.016) {
    this.userDot.position.set(x, y + 0.25, z);
    this.userRing.position.set(x, y + 0.06, z);
    this.ringPhase += dt * 3;
    const pulse = 1 + Math.sin(this.ringPhase) * 0.18;
    this.userRing.scale.setScalar(pulse);
    (this.userRing.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(this.ringPhase) * 0.2;
  }

  updateFloorFocus() {
    for (const g of this.floors.values()) {
      const ord = g.userData.ordinal as number;
      g.position.y = this.explode * ord * 7;

      let show = true;
      let opacity = 0.42;
      if (this.focusOrdinal != null && this.explode < 0.05) {
        // Cull floors clearly above the traveler (reference film)
        if (ord > this.focusOrdinal + 0.15) show = false;
        else if (Math.abs(ord - this.focusOrdinal) < 0.15) opacity = 0.5;
        else opacity = 0.18;
      } else if (this.explode > 0.05) {
        show = true;
        opacity = Math.abs((this.focusOrdinal ?? ord) - ord) < 0.2 ? 0.5 : 0.16;
      }
      g.visible = show;
      g.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m && m.transparent) {
          m.opacity = opacity;
          m.depthWrite = opacity > 0.35;
        }
      });
    }
  }

  resize(w: number, h: number) {
    this.routeMat?.resolution.set(w, h);
  }
}

export async function loadNetwork() {
  return fetch("/data/network.json").then((r) => r.json());
}

export async function loadPois(): Promise<Poi[]> {
  return fetch("/data/pois.json").then((r) => r.json());
}

export async function loadManifest(): Promise<Manifest> {
  return fetch("/data/manifest.json").then((r) => r.json());
}
