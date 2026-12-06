import * as THREE from "three";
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

/** Per-floor tint so layers read clearly in the blueprint. */
const FLOOR_TINT: Record<string, number> = {
  B1: 0xb8c8d8, // cooler subway
  G: 0xd8d2c4,
  "1F": 0xe4d8c8, // warmer above
};

export class StationWorld {
  readonly group = new THREE.Group();
  readonly floors = new Map<string, THREE.Group>();
  private floorMats = new Map<string, THREE.MeshLambertMaterial>();
  private edgeMats = new Map<string, THREE.LineBasicMaterial>();
  routeLine: THREE.Line | null = null;
  userDot: THREE.Mesh;
  userRing: THREE.Mesh;
  explode = 0;
  /** smoothed focus ordinal for opacity animation */
  focusOrdinal = 1;
  private verticals = new THREE.Group();
  private ringPhase = 0;
  private routeVisible = false;

  constructor() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xd0d4d8, 1.05);
    const dir = new THREE.DirectionalLight(0xffffff, 0.55);
    dir.position.set(40, 120, 60);
    this.group.add(hemi, dir);

    const dotMat = new THREE.MeshBasicMaterial({ color: YOU, depthTest: true });
    this.userDot = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 24), dotMat);
    this.userDot.renderOrder = 20;
    this.userRing = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 2.0, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.userRing.rotation.x = -Math.PI / 2;
    this.userRing.renderOrder = 21;
    this.group.add(this.userDot, this.userRing, this.verticals);
  }

  async load(manifest: Manifest) {
    for (const chunk of manifest.chunks) {
      const geo = await loadChunk(`/data/${chunk.file}`);
      const tint = FLOOR_TINT[chunk.floor] ?? 0xd8d8d8;
      const mat = new THREE.MeshLambertMaterial({
        color: tint,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: true,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const edgeMat = new THREE.LineBasicMaterial({
        color: 0x3a3a3a,
        transparent: true,
        opacity: 0.75,
      });
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), edgeMat);
      const g = new THREE.Group();
      g.add(mesh, edges);
      g.userData = { floor: chunk.floor, ordinal: chunk.ordinal, y: chunk.y };
      this.floors.set(chunk.floor, g);
      this.floorMats.set(chunk.floor, mat);
      this.edgeMats.set(chunk.floor, edgeMat);
      this.group.add(g);
    }
  }

  setRouteVisible(on: boolean) {
    this.routeVisible = on;
    if (this.routeLine) this.routeLine.visible = on;
    this.verticals.visible = on;
  }

  setRoute(nodes: NavNode[], path: number[]) {
    if (this.routeLine) {
      this.group.remove(this.routeLine);
      this.routeLine.geometry.dispose();
      (this.routeLine.material as THREE.Material).dispose();
      this.routeLine = null;
    }
    while (this.verticals.children.length) {
      const c = this.verticals.children[0] as THREE.Mesh;
      this.verticals.remove(c);
      c.geometry?.dispose();
      (c.material as THREE.Material)?.dispose();
    }

    if (path.length < 2) return;

    const positions: number[] = [];
    for (const i of path) {
      const n = nodes[i];
      positions.push(n.x, n.y + 0.35, n.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: ROUTE,
      linewidth: 2,
      transparent: true,
      opacity: 0.95,
    });
    this.routeLine = new THREE.Line(geo, mat);
    this.routeLine.visible = this.routeVisible;
    this.group.add(this.routeLine);

    for (let i = 1; i < path.length; i++) {
      const a = nodes[path[i - 1]];
      const b = nodes[path[i]];
      if (Math.abs(a.ordinal - b.ordinal) < 0.05) continue;
      const mid = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.2, (a.z + b.z) / 2);
      const h = Math.abs(a.y - b.y) + 2;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, h),
        new THREE.MeshBasicMaterial({
          color: ROUTE,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      plane.position.copy(mid);
      plane.lookAt(b.x, mid.y, b.z);
      this.verticals.add(plane);
    }
    this.verticals.visible = this.routeVisible;
  }

  setUserAt(x: number, y: number, z: number, dt = 0.016) {
    this.userDot.position.set(x, y + 0.4, z);
    this.userRing.position.set(x, y + 0.08, z);
    this.ringPhase += dt * 3;
    const pulse = 1 + Math.sin(this.ringPhase) * 0.16;
    this.userRing.scale.setScalar(pulse);
  }

  /**
   * Animate floor stack: active solid, above glass, explode when zoomed out.
   * focusOrdinal may be fractional during transitions (subway ↔ upstairs).
   */
  updateFloorFocus(explodeTarget = 0) {
    this.explode = THREE.MathUtils.lerp(this.explode, explodeTarget, 0.08);

    for (const [id, g] of this.floors) {
      const ord = g.userData.ordinal as number;
      g.position.y = this.explode * ord * 14;

      const delta = ord - this.focusOrdinal;
      let opacity = 0.9;
      let edge = 0.7;
      const crossing = Math.abs(delta) < 0.85; // mid floor-change animation window
      if (Math.abs(delta) < 0.35) {
        opacity = THREE.MathUtils.lerp(0.55, 0.96, 1 - Math.abs(delta) / 0.35);
        edge = 0.9;
        g.visible = true;
      } else if (delta > 0) {
        opacity = THREE.MathUtils.clamp(0.1 + this.explode * 0.12, 0.06, 0.28);
        edge = 0.28;
        g.visible = this.explode > 0.12 || delta < 1.3;
      } else {
        opacity = THREE.MathUtils.clamp(0.4 - Math.abs(delta) * 0.07, 0.2, 0.5);
        edge = 0.45;
        g.visible = true;
      }
      if (crossing && Math.abs(delta) > 0.2) {
        // brighter edges while animating between subway / upstairs
        opacity = Math.min(0.98, opacity + 0.12);
        edge = Math.min(1, edge + 0.2);
      }

      const mat = this.floorMats.get(id);
      const em = this.edgeMats.get(id);
      if (mat) {
        mat.opacity = opacity;
        mat.depthWrite = opacity > 0.4;
        mat.transparent = opacity < 0.98;
        // subtle emissive pulse on the floor you're arriving on
        const arrive = 1 - Math.min(1, Math.abs(delta) / 0.5);
        mat.emissive.setHex(FLOOR_TINT[id] ?? 0xd8d8d8);
        mat.emissiveIntensity = arrive * 0.12;
      }
      if (em) em.opacity = edge;
    }
  }

  resize(_w: number, _h: number) {
    /* line materials no longer need resolution */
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
