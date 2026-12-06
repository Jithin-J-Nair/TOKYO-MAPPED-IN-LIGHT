import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { glassMaterial, loadChunk } from "./loadChunk";
import type { Network, NavNode } from "@/nav/astar";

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

export class StationWorld {
  readonly group = new THREE.Group();
  readonly floors = new Map<string, THREE.Group>();
  routeLine: Line2 | null = null;
  routeMat: LineMaterial | null = null;
  userDot: THREE.Mesh;
  userRing: THREE.Mesh;
  explode = 0;
  focusOrdinal: number | null = null;
  private connectors: THREE.Group;

  constructor() {
    const amb = new THREE.AmbientLight(0xffffff, 0.85);
    const dir = new THREE.DirectionalLight(0xffffff, 0.55);
    dir.position.set(40, 80, 30);
    this.group.add(amb, dir);

    const dotMat = new THREE.MeshBasicMaterial({ color: 0x1f6feb });
    this.userDot = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), dotMat);
    this.userRing = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.95, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
    );
    this.userRing.rotation.x = -Math.PI / 2;
    this.group.add(this.userDot, this.userRing);
    this.connectors = new THREE.Group();
    this.group.add(this.connectors);
  }

  async load(manifest: Manifest) {
    for (const chunk of manifest.chunks) {
      const geo = await loadChunk(`/data/${chunk.file}`);
      const mat = glassMaterial(0.32);
      const mesh = new THREE.Mesh(geo, mat);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 25),
        new THREE.LineBasicMaterial({ color: 0x5a5a5a, transparent: true, opacity: 0.55 }),
      );
      const g = new THREE.Group();
      g.add(mesh, edges);
      g.userData = { floor: chunk.floor, ordinal: chunk.ordinal, y: chunk.y };
      this.floors.set(chunk.floor, g);
      this.group.add(g);
    }
  }

  async loadConnectors(url = "/data/connectors.json") {
    const list: {
      kind: string;
      ax: number;
      ay: number;
      az: number;
      bx: number;
      by: number;
      bz: number;
    }[] = await fetch(url).then((r) => r.json());
    const stairMat = new THREE.MeshBasicMaterial({
      color: 0xd61f6e,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    for (const c of list) {
      if (c.kind === "elevator") {
        const h = Math.abs(c.by - c.ay) || 4.6;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, h, 2.2),
          new THREE.MeshBasicMaterial({
            color: 0x888888,
            transparent: true,
            opacity: 0.25,
            depthWrite: false,
          }),
        );
        box.position.set(c.ax, (c.ay + c.by) / 2, c.az);
        this.connectors.add(box);
      } else {
        const geo = new LineGeometry();
        geo.setPositions([c.ax, c.ay + 0.2, c.az, c.bx, c.by + 0.2, c.bz]);
        const mat = new LineMaterial({
          color: 0xd61f6e,
          linewidth: 4,
          transparent: true,
          opacity: 0.65,
          worldUnits: false,
        });
        mat.resolution.set(window.innerWidth, window.innerHeight);
        const line = new Line2(geo, mat);
        this.connectors.add(line);
        // translucent hatch volume
        const mid = new THREE.Vector3(
          (c.ax + c.bx) / 2,
          (c.ay + c.by) / 2,
          (c.az + c.bz) / 2,
        );
        const len = Math.hypot(c.ax - c.bx, c.ay - c.by, c.az - c.bz);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, Math.max(2, len)), stairMat);
        slab.position.copy(mid);
        const yaw = Math.atan2(c.bz - c.az, c.bx - c.ax);
        const pitch = Math.atan2(c.by - c.ay, Math.hypot(c.bx - c.ax, c.bz - c.az));
        slab.rotation.y = -yaw;
        slab.rotation.x = -pitch;
        this.connectors.add(slab);
      }
    }
  }

  setRoute(nodes: NavNode[], path: number[], resolution: THREE.Vector2) {
    if (this.routeLine) {
      this.group.remove(this.routeLine);
      this.routeLine.geometry.dispose();
      this.routeMat?.dispose();
      this.routeLine = null;
    }
    if (path.length < 2) return;
    const positions: number[] = [];
    for (const i of path) {
      const n = nodes[i];
      positions.push(n.x, n.y + 0.35, n.z);
    }
    const geo = new LineGeometry();
    geo.setPositions(positions);
    this.routeMat = new LineMaterial({
      color: 0xd61f6e,
      linewidth: 5,
      transparent: true,
      opacity: 0.95,
      worldUnits: false,
    });
    this.routeMat.resolution.copy(resolution);
    this.routeLine = new Line2(geo, this.routeMat);
    this.group.add(this.routeLine);
  }

  setUserAt(x: number, y: number, z: number) {
    this.userDot.position.set(x, y + 0.2, z);
    this.userRing.position.set(x, y + 0.05, z);
  }

  updateFloorFocus(dt: number) {
    for (const g of this.floors.values()) {
      const ord = g.userData.ordinal as number;
      const baseY = g.userData.y as number;
      const targetY = baseY + (this.explode * ord * 6);
      g.position.y += (targetY - baseY - g.position.y) * Math.min(1, dt * 4);
      // actually keep mesh at authored y; explode offsets group
      g.position.y = this.explode * ord * 6;
      let opacity = 0.32;
      if (this.focusOrdinal != null) {
        if (Math.abs(ord - this.focusOrdinal) < 0.01) opacity = 0.5;
        else if (ord > this.focusOrdinal) opacity = 0.08;
        else opacity = 0.16;
      }
      g.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined;
        if (m && "opacity" in m) {
          m.opacity = opacity;
          m.depthWrite = opacity > 0.25;
        }
      });
    }
  }

  resize(w: number, h: number) {
    this.routeMat?.resolution.set(w, h);
  }
}

export async function loadNetwork(): Promise<Network> {
  return fetch("/data/network.json").then((r) => r.json());
}

export async function loadPois(): Promise<Poi[]> {
  return fetch("/data/pois.json").then((r) => r.json());
}

export async function loadManifest(): Promise<Manifest> {
  return fetch("/data/manifest.json").then((r) => r.json());
}
