import * as THREE from "three";
import { loadChunk } from "./loadChunk";
import { buildRouteRibbons, buildVerticalRibbon } from "./routeRibbon";
import { filmFloorMaterial } from "./atmosphere";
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
  private routeGroup: THREE.Group | null = null;
  private routeCurve: THREE.CatmullRomCurve3 | null = null;
  private verticals = new THREE.Group();
  private particles: THREE.Points | null = null;
  private particleAttr: THREE.BufferAttribute | null = null;
  private xray: THREE.Points | null = null;
  private xrayMat: THREE.PointsMaterial | null = null;
  userMarker: THREE.Group;
  explode = 0;
  focusOrdinal: number | null = 1;
  xrayAmount = 0;
  /** 0 = normal travel, 1 = full vertical beat presentation */
  verticalAmount = 0;
  private pulse = 0;
  private quality: "high" | "mid" | "low" = "high";
  private hemi: THREE.HemisphereLight;

  constructor() {
    this.group.add(new THREE.AmbientLight(0xfff2e6, 0.45));
    this.hemi = new THREE.HemisphereLight(0xfff7ef, 0xb8b0a4, 0.7);
    const sun = new THREE.DirectionalLight(0xfff0e2, 0.65);
    sun.position.set(55, 110, 35);
    const fill = new THREE.DirectionalLight(0xdde4ef, 0.18);
    fill.position.set(-40, 30, -20);
    this.group.add(this.hemi, sun, fill, this.verticals);
    this.userMarker = this.buildTraveller();
    this.group.add(this.userMarker);
  }

  setQuality(q: "high" | "mid" | "low") {
    this.quality = q;
  }

  private buildTraveller() {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.28, 0.14, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    pad.position.y = 0.04;
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.48, 0.55, 6, 12),
      new THREE.MeshBasicMaterial({ color: YOU }),
    );
    body.position.y = 0.72;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.07, 8, 36),
      new THREE.MeshBasicMaterial({ color: YOU, transparent: true, opacity: 0.85 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.08;
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.35, 2.25, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.02;
    halo.name = "halo";
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.4, 1.2, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.7, 0.95);
    arrow.name = "dir";
    const trail = new THREE.Mesh(
      new THREE.PlaneGeometry(0.4, 2.2),
      new THREE.MeshBasicMaterial({
        color: YOU,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(0, 0.06, -1.25);
    trail.name = "trail";
    g.add(pad, rim, body, halo, arrow, trail);
    g.renderOrder = 20;
    return g;
  }

  async load(manifest: Manifest) {
    for (const chunk of manifest.chunks) {
      if (!["1F", "G", "B1"].includes(chunk.floor)) continue;
      const geo = await loadChunk(`/data/${chunk.file}`);
      const mat = filmFloorMaterial();
      const mesh = new THREE.Mesh(geo, mat);
      const edgeMat = new THREE.LineBasicMaterial({
        color: 0x3a3834,
        transparent: true,
        opacity: 0.28,
      });
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), edgeMat);
      const g = new THREE.Group();
      g.add(mesh, edges);
      g.userData = { floor: chunk.floor, ordinal: chunk.ordinal, y: chunk.y };
      this.floors.set(chunk.floor, g);
      this.group.add(g);
    }
    this.buildXrayCloud();
  }

  private buildXrayCloud() {
    const pts: number[] = [];
    const budget = this.quality === "low" ? 900 : this.quality === "mid" ? 2000 : 3600;
    for (const g of this.floors.values()) {
      const ord = (g.userData.ordinal as number) ?? 0;
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || !mesh.geometry) return;
        const pos = mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
        if (!pos) return;
        const step = Math.max(1, Math.floor(pos.count / Math.max(1, budget / this.floors.size)));
        for (let i = 0; i < pos.count; i += step) {
          // Bake a slight per-floor lift so explode still reads if plates ghost out
          pts.push(pos.getX(i), pos.getY(i) + ord * 0.02, pos.getZ(i));
        }
      });
    }
    if (!pts.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    // PointsMaterial: reliable on SwiftShader / ANGLE (custom gl_PointSize often fails)
    this.xrayMat = new THREE.PointsMaterial({
      color: 0x1c1b19,
      size: 1.15,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.xray = new THREE.Points(geo, this.xrayMat);
    this.xray.visible = false;
    this.xray.renderOrder = 5;
    this.group.add(this.xray);
  }

  setRoute(nodes: NavNode[], path: number[], _resolution: THREE.Vector2) {
    if (this.routeGroup) {
      this.group.remove(this.routeGroup);
      this.routeGroup.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      this.routeGroup = null;
      this.routeCurve = null;
    }
    while (this.verticals.children.length) {
      const c = this.verticals.children[0];
      this.verticals.remove(c);
      c.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (m.material as THREE.Material)?.dispose?.();
      });
    }
    if (this.particles) {
      this.group.remove(this.particles);
      this.particles.geometry.dispose();
      (this.particles.material as THREE.Material).dispose();
      this.particles = null;
    }
    if (path.length < 2) return;

    const pts: THREE.Vector3[] = [];
    for (const i of path) {
      const n = nodes[i];
      pts.push(new THREE.Vector3(n.x, n.y + 0.3, n.z));
    }
    const { group, curve } = buildRouteRibbons(pts);
    this.routeGroup = group;
    this.routeCurve = curve;
    this.group.add(group);

    for (let i = 1; i < path.length; i++) {
      const a = nodes[path[i - 1]];
      const b = nodes[path[i]];
      if (Math.abs(a.ordinal - b.ordinal) < 0.05) continue;
      this.verticals.add(
        buildVerticalRibbon(
          new THREE.Vector3(a.x, a.y + 0.2, a.z),
          new THREE.Vector3(b.x, b.y + 0.2, b.z),
        ),
      );
    }

    const N = this.quality === "low" ? 40 : this.quality === "mid" ? 72 : 110;
    const arr = new Float32Array(N * 3);
    this.particleAttr = new THREE.BufferAttribute(arr, 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", this.particleAttr);
    this.particles = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: ROUTE,
        size: this.quality === "low" ? 0.7 : 0.9,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    this.particles.renderOrder = 15;
    this.group.add(this.particles);
  }

  updateRouteProgress(progress: number, dt: number) {
    if (!this.particleAttr || !this.routeCurve) return;
    const N = this.particleAttr.count;
    for (let i = 0; i < N; i++) {
      let u = progress * 0.92 + (i / N) * 0.28 + this.pulse * 0.02;
      u = u - Math.floor(u);
      u = THREE.MathUtils.clamp(u, 0, 0.9999);
      const p = this.routeCurve.getPointAt(u);
      if (!p) continue;
      this.particleAttr.setXYZ(i, p.x, p.y + 0.25, p.z);
    }
    this.particleAttr.needsUpdate = true;

    this.pulse += dt;
    const vertBoost = 0.55 + this.verticalAmount * 0.45;
    for (const v of this.verticals.children) {
      const flow = v.children.find((c) => c.userData.kind === "flow");
      if (!flow) continue;
      for (const chev of flow.children) {
        const phase = (chev.userData.phase as number) ?? 0;
        const mat = (chev as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.opacity =
          vertBoost * (0.35 + 0.5 * (0.5 + 0.5 * Math.sin(this.pulse * 4.5 + phase * Math.PI * 2)));
      }
    }
  }

  setUserAt(x: number, y: number, z: number, tan: THREE.Vector3, dt = 0.016) {
    this.userMarker.position.set(x, y + 0.05, z);
    const yaw = Math.atan2(tan.x, tan.z);
    this.userMarker.rotation.y = yaw;
    const halo = this.userMarker.getObjectByName("halo") as THREE.Mesh | undefined;
    const trail = this.userMarker.getObjectByName("trail") as THREE.Mesh | undefined;
    this.pulse += dt;
    if (halo) {
      halo.scale.setScalar(1 + Math.sin(this.pulse * 3.2) * 0.14);
      (halo.material as THREE.MeshBasicMaterial).opacity = 0.48 + Math.sin(this.pulse * 3.2) * 0.22;
    }
    if (trail) {
      (trail.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(this.pulse * 5) * 0.1;
    }
  }

  setXray(amount: number) {
    this.xrayAmount = THREE.MathUtils.clamp(amount, 0, 1);
    if (!this.xray || !this.xrayMat) return;
    this.xray.visible = this.xrayAmount > 0.02;
    this.xrayMat.opacity = this.xrayAmount * 0.9;
    this.xrayMat.size = 0.85 + this.xrayAmount * 1.1;
    // Lift the point cloud with explode so layers read in oblique view
    this.xray.position.y = this.explode * 10;
    if (this.routeGroup) {
      this.routeGroup.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (!m?.color) return;
        if (m.color.getHex() === ROUTE) m.opacity = 0.98;
        else if (m.color.getHex() === 0xffffff) m.opacity = 0.92;
      });
    }
  }

  updateFloorFocus() {
    if (this.xray) this.xray.position.y = this.explode * 18;
    for (const g of this.floors.values()) {
      const ord = g.userData.ordinal as number;
      const baseExplode = this.explode * ord * 28;
      const vertSep =
        this.verticalAmount > 0.05 && this.focusOrdinal != null
          ? this.verticalAmount * (ord - this.focusOrdinal) * 8
          : 0;
      g.position.y = baseExplode + vertSep;

      let opacity = 0.9;
      let edge = 0.28;
      let xray = 0;
      if (this.xrayAmount > 0.05) {
        opacity = THREE.MathUtils.lerp(0.9, 0.12, this.xrayAmount);
        edge = THREE.MathUtils.lerp(0.28, 0.55, this.xrayAmount);
        xray = this.xrayAmount;
        g.visible = true;
      } else if (this.focusOrdinal != null && this.explode < 0.08) {
        const d = ord - this.focusOrdinal;
        if (this.verticalAmount > 0.2) {
          if (Math.abs(d) < 0.35) {
            opacity = 0.94;
            edge = 0.45;
            g.visible = true;
          } else if (Math.abs(d) < 1.2) {
            opacity = THREE.MathUtils.lerp(0.4, 0.62, this.verticalAmount);
            edge = 0.35;
            g.visible = true;
          } else {
            opacity = 0.1;
            edge = 0.12;
            g.visible = d < 1.6;
          }
        } else if (d > 0.2) {
          opacity = 0.12;
          edge = 0.14;
          g.visible = d < 1.15;
        } else if (Math.abs(d) < 0.25) {
          opacity = 0.92;
          edge = 0.4;
          g.visible = true;
        } else {
          opacity = 0.28;
          edge = 0.2;
          g.visible = true;
        }
      } else {
        g.visible = true;
        opacity = this.explode > 0.2 ? 0.15 : 0.88;
        edge = this.explode > 0.2 ? 0.42 : 0.28;
        xray = this.explode > 0.2 ? this.explode * 0.7 : 0;
      }
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        const mat = mesh.material as THREE.ShaderMaterial;
        if (mat?.isShaderMaterial && mat.uniforms?.uOpacity) {
          mat.uniforms.uOpacity.value = opacity;
          mat.uniforms.uXray.value = xray;
          mat.uniforms.uEdge.value = edge + 0.2;
          mat.depthWrite = opacity > 0.4 && xray < 0.5;
        }
        if (mesh.material instanceof THREE.LineBasicMaterial) {
          mesh.material.opacity = edge;
        }
      });
    }
  }

  resize(_w: number, _h: number) {
    /* tubes are world-space — no resolution uniform */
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
