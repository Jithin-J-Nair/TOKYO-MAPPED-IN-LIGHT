import * as THREE from "three";
import { loadChunk } from "./loadChunk";

export type Manifest = {
  attribution: string;
  floorHeight: number;
  chunks: {
    id: string;
    floor: string;
    ordinal: number;
    y: number;
    file: string;
    color?: number[];
  }[];
  bbox: { minX: number; maxX: number; minZ: number; maxZ: number };
  floorColors?: Record<string, number[]>;
  floorZ?: Record<string, number>;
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

const YOU = 0x4285f4;

/** Fallback — matches MapLibre index.html FLOOR_COLORS */
const DEFAULT_FLOOR_COLOR: Record<string, number> = {
  B2: 0x7f00ff,
  B1: 0x0000ff,
  "0F": 0xffffff,
  "1F": 0x00ff00,
};

export class StationWorld {
  readonly group = new THREE.Group();
  readonly floors = new Map<string, THREE.Group>();
  private floorMats = new Map<string, THREE.MeshBasicMaterial>();
  private edgeMats = new Map<string, THREE.LineBasicMaterial>();
  private links: THREE.LineSegments | null = null;
  userDot: THREE.Mesh;
  userRing: THREE.Mesh;
  explode = 0;
  focusOrdinal = 1;
  private ringPhase = 0;
  private floorColors: Record<string, number> = { ...DEFAULT_FLOOR_COLOR };

  constructor() {
    // Flat / unlit like deck.gl MATERIAL_FLAT (ambient 1, diffuse 0)
    this.group.add(new THREE.AmbientLight(0xffffff, 1));

    this.userDot = new THREE.Mesh(
      new THREE.CircleGeometry(1.4, 32),
      new THREE.MeshBasicMaterial({ color: YOU, depthTest: true, side: THREE.DoubleSide }),
    );
    this.userDot.rotation.x = -Math.PI / 2;
    this.userDot.renderOrder = 20;
    this.userRing = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 2.6, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.userRing.rotation.x = -Math.PI / 2;
    this.userRing.renderOrder = 21;
    this.group.add(this.userDot, this.userRing);
  }

  async load(manifest: Manifest) {
    if (manifest.floorColors) {
      for (const [k, rgb] of Object.entries(manifest.floorColors)) {
        this.floorColors[k] = new THREE.Color(rgb[0], rgb[1], rgb[2]).getHex();
      }
    }

    for (const chunk of manifest.chunks) {
      const geo = await loadChunk(`/data/${chunk.file}`);
      const hex = this.floorColors[chunk.floor] ?? 0xcccccc;
      const underground = chunk.floor.startsWith("B");
      // MapLibre: fill alpha ~30–50/255, strong stroke color
      const mat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: underground ? 0.22 : 0.14,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexColors: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const edgeMat = new THREE.LineBasicMaterial({
        color: hex,
        transparent: true,
        opacity: underground ? 0.95 : 0.85,
      });
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 18), edgeMat);
      const g = new THREE.Group();
      g.add(mesh, edges);
      g.userData = { floor: chunk.floor, ordinal: chunk.ordinal, y: chunk.y, baseY: 0 };
      this.floors.set(chunk.floor, g);
      this.floorMats.set(chunk.floor, mat);
      this.edgeMats.set(chunk.floor, edgeMat);
      this.group.add(g);
    }

    await this.loadLinks();
  }

  private async loadLinks() {
    try {
      const segs: number[][][] = await fetch("/data/links.json").then((r) => r.json());
      const positions: number[] = [];
      for (const seg of segs) {
        for (let i = 1; i < seg.length; i++) {
          const a = seg[i - 1];
          const b = seg[i];
          positions.push(a[0], a[1], a[2], b[0], b[1], b[2]);
        }
      }
      if (!positions.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      // MapLibre cyan links
      const mat = new THREE.LineBasicMaterial({
        color: 0x00ffff,
        transparent: true,
        opacity: 0.35,
        depthTest: false,
      });
      this.links = new THREE.LineSegments(geo, mat);
      this.links.renderOrder = 5;
      this.group.add(this.links);
    } catch {
      /* optional */
    }
  }

  setUserAt(x: number, y: number, z: number, dt = 0.016) {
    this.userDot.position.set(x, y + 0.5, z);
    this.userRing.position.set(x, y + 0.45, z);
    this.ringPhase += dt * 3;
    this.userRing.scale.setScalar(1 + Math.sin(this.ringPhase) * 0.15);
  }

  /**
   * MapLibre-style layer focus: active floor brighter fill+edges,
   * other floors ghosted; explode separates Z when zoomed out.
   */
  updateFloorFocus(explodeTarget = 0) {
    this.explode = THREE.MathUtils.lerp(this.explode, explodeTarget, 0.1);

    for (const [id, g] of this.floors) {
      const ord = g.userData.ordinal as number;
      // Extra visual separation on top of baked Z (their Z already ~15m apart)
      g.position.y = this.explode * ord * 8;

      const delta = ord - this.focusOrdinal;
      const underground = id.startsWith("B");
      const mat = this.floorMats.get(id);
      const em = this.edgeMats.get(id);
      let fill = underground ? 0.22 : 0.14;
      let edge = underground ? 0.95 : 0.85;

      if (Math.abs(delta) < 0.4) {
        fill = underground ? 0.38 : 0.28;
        edge = 1.0;
        g.visible = true;
      } else if (delta > 0) {
        fill = 0.04 + this.explode * 0.06;
        edge = 0.25 + this.explode * 0.2;
        g.visible = this.explode > 0.08 || delta < 1.5;
      } else {
        fill = 0.1;
        edge = 0.4;
        g.visible = true;
      }

      if (mat) {
        mat.opacity = fill;
        mat.transparent = true;
        mat.depthWrite = false;
      }
      if (em) em.opacity = edge;
    }

    if (this.links) {
      (this.links.material as THREE.LineBasicMaterial).opacity = 0.2 + this.explode * 0.25;
    }
  }

  resize(_w: number, _h: number) {}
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
