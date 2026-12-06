import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { loadChunk } from "./loadChunk";
import type { NavNode } from "@/nav/astar";

export type Manifest = {
  attribution: string;
  floorHeight: number;
  origin?: { lon: number; lat: number };
  chunks: { id: string; floor: string; ordinal: number; y: number; file: string }[];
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
  private floorMats: THREE.MeshLambertMaterial[] = [];
  private edgeMats: THREE.LineBasicMaterial[] = [];
  private casing: Line2 | null = null;
  private route: Line2 | null = null;
  private casingMat: LineMaterial | null = null;
  private routeMat: LineMaterial | null = null;
  private verticals = new THREE.Group();
  private particles: THREE.Points | null = null;
  private particleGeo: THREE.BufferGeometry | null = null;
  private particleAttr: THREE.BufferAttribute | null = null;
  userMarker: THREE.Group;
  explode = 0;
  focusOrdinal: number | null = 1;
  private pulse = 0;

  constructor() {
    this.group.add(new THREE.AmbientLight(0xfff6ea, 0.85));
    const sun = new THREE.DirectionalLight(0xfff2e0, 0.55);
    sun.position.set(40, 80, 30);
    this.group.add(sun);
    this.group.add(this.verticals);

    this.userMarker = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 28),
      new THREE.MeshBasicMaterial({ color: YOU, side: THREE.DoubleSide }),
    );
    disc.rotation.x = -Math.PI / 2;
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.85, 36),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.name = "halo";
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 1.1, 10),
      new THREE.MeshBasicMaterial({ color: YOU }),
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.y = 0.7;
    cone.name = "dir";
    this.userMarker.add(disc, halo, cone);
    this.userMarker.renderOrder = 20;
    this.group.add(this.userMarker);
  }

  async load(manifest: Manifest) {
    for (const chunk of manifest.chunks) {
      // JR source floors only
      if (!["1F", "G", "B1"].includes(chunk.floor)) continue;
      const geo = await loadChunk(`/data/${chunk.file}`);
      const mat = new THREE.MeshLambertMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: true,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const edgeMat = new THREE.LineBasicMaterial({
        color: 0x4a4a48,
        transparent: true,
        opacity: 0.45,
      });
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), edgeMat);
      const g = new THREE.Group();
      g.add(mesh, edges);
      g.userData = { floor: chunk.floor, ordinal: chunk.ordinal, y: chunk.y };
      this.floors.set(chunk.floor, g);
      this.floorMats.push(mat);
      this.edgeMats.push(edgeMat);
      this.group.add(g);
    }
  }

  setRoute(nodes: NavNode[], path: number[], resolution: THREE.Vector2) {
    const disposeLine = (line: Line2 | null, mat: LineMaterial | null) => {
      if (line) {
        this.group.remove(line);
        line.geometry.dispose();
      }
      mat?.dispose();
    };
    disposeLine(this.route, this.routeMat);
    disposeLine(this.casing, this.casingMat);
    this.route = this.casing = null;
    this.routeMat = this.casingMat = null;
    while (this.verticals.children.length) {
      const c = this.verticals.children[0] as THREE.Mesh;
      this.verticals.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }
    if (this.particles) {
      this.group.remove(this.particles);
      this.particleGeo?.dispose();
      (this.particles.material as THREE.Material).dispose();
      this.particles = null;
    }
    if (path.length < 2) return;

    const positions: number[] = [];
    for (const i of path) {
      const n = nodes[i];
      positions.push(n.x, n.y + 0.28, n.z);
    }

    const make = (color: number, width: number) => {
      const geo = new LineGeometry();
      geo.setPositions(positions);
      const mat = new LineMaterial({
        color,
        linewidth: width,
        transparent: true,
        opacity: 0.98,
        worldUnits: false,
        depthTest: true,
      });
      mat.resolution.copy(resolution);
      return { line: new Line2(geo, mat), mat };
    };

    const cas = make(0xffffff, 10);
    const rt = make(ROUTE, 6);
    this.casing = cas.line;
    this.casingMat = cas.mat;
    this.route = rt.line;
    this.routeMat = rt.mat;
    this.group.add(this.casing, this.route);

    for (let i = 1; i < path.length; i++) {
      const a = nodes[path[i - 1]];
      const b = nodes[path[i]];
      if (Math.abs(a.ordinal - b.ordinal) < 0.05) continue;
      const mid = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.3, (a.z + b.z) / 2);
      const h = Math.abs(a.y - b.y) + 1.8;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, h),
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

    // Route particles (procedural, GPU buffer)
    const N = 120;
    const arr = new Float32Array(N * 3);
    this.particleAttr = new THREE.BufferAttribute(arr, 3);
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute("position", this.particleAttr);
    this.particles = new THREE.Points(
      this.particleGeo,
      new THREE.PointsMaterial({
        color: ROUTE,
        size: 1.2,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    );
    this.particles.renderOrder = 15;
    this.group.add(this.particles);
    this._pathPositions = positions;
  }

  private _pathPositions: number[] = [];

  updateRouteProgress(progress: number, dt: number) {
    if (!this.particleAttr || this._pathPositions.length < 6) return;
    const pts = this._pathPositions.length / 3;
    const N = this.particleAttr.count;
    for (let i = 0; i < N; i++) {
      const u = (progress + i / N * 0.35) % 1;
      const f = u * (pts - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(pts - 1, i0 + 1);
      const t = f - i0;
      const a = i0 * 3;
      const b = i1 * 3;
      this.particleAttr.setXYZ(
        i,
        THREE.MathUtils.lerp(this._pathPositions[a], this._pathPositions[b], t),
        THREE.MathUtils.lerp(this._pathPositions[a + 1], this._pathPositions[b + 1], t) + 0.4,
        THREE.MathUtils.lerp(this._pathPositions[a + 2], this._pathPositions[b + 2], t),
      );
    }
    this.particleAttr.needsUpdate = true;
    this.pulse += dt;
  }

  setUserAt(x: number, y: number, z: number, tan: THREE.Vector3, dt = 0.016) {
    this.userMarker.position.set(x, y + 0.15, z);
    const yaw = Math.atan2(tan.x, tan.z);
    this.userMarker.rotation.y = yaw;
    const halo = this.userMarker.getObjectByName("halo") as THREE.Mesh;
    if (halo) {
      this.pulse += dt;
      const s = 1 + Math.sin(this.pulse * 3) * 0.12;
      halo.scale.setScalar(s);
      (halo.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(this.pulse * 3) * 0.2;
    }
  }

  updateFloorFocus() {
    for (const g of this.floors.values()) {
      const ord = g.userData.ordinal as number;
      g.position.y = this.explode * ord * 10;
      let opacity = 0.72;
      let edge = 0.4;
      if (this.focusOrdinal != null && this.explode < 0.08) {
        const d = ord - this.focusOrdinal;
        if (d > 0.2) {
          opacity = 0.12;
          edge = 0.2;
          g.visible = d < 1.1;
        } else if (Math.abs(d) < 0.2) {
          opacity = 0.82;
          edge = 0.55;
          g.visible = true;
        } else {
          opacity = 0.28;
          edge = 0.28;
          g.visible = true;
        }
      } else {
        g.visible = true;
        opacity = this.explode > 0.2 ? 0.22 : 0.7;
        edge = this.explode > 0.2 ? 0.35 : 0.45;
      }
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        const m = mesh.material as THREE.MeshLambertMaterial | undefined;
        if (m && "opacity" in m && m.transparent !== undefined && !(m instanceof THREE.LineBasicMaterial)) {
          if (m.vertexColors) {
            m.opacity = opacity;
            m.transparent = opacity < 0.95;
            m.depthWrite = opacity > 0.4;
          }
        }
        if (mesh.material instanceof THREE.LineBasicMaterial) {
          mesh.material.opacity = edge;
        }
      });
    }
  }

  resize(w: number, h: number) {
    this.routeMat?.resolution.set(w, h);
    this.casingMat?.resolution.set(w, h);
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
