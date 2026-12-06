import * as THREE from "three";
import {
  astar,
  buildLegs,
  instructionFor,
  nearestNode,
  type Network,
  type Leg,
} from "./astar";

export type DemoEndpoints = {
  startName: string;
  endName: string;
};

export type JourneySnapshot = {
  path: number[];
  edgeTypes: number[];
  legs: Leg[];
  metres: number;
  progress: number;
  playing: boolean;
  phase: "opening" | "travel" | "arrive" | "finale";
  illustrative: true;
};

/** Illustrative DEMO journey — not a validated navigation product. */
export class JourneyController {
  path: number[] = [];
  edgeTypes: number[] = [];
  legs: Leg[] = [];
  metres = 0;
  progress = 0;
  playing = true;
  phase: JourneySnapshot["phase"] = "opening";
  speed = 0.048;
  readonly illustrative = true as const;

  build(
    network: Network,
    pois: { name: string | null; x: number; y: number; z: number; ordinal: number }[],
    ends: DemoEndpoints = { startName: "丸の内中央", endName: "日本橋" },
  ) {
    const a = pois.find((p) => p.name && p.name.includes(ends.startName));
    const b = pois.find((p) => p.name && p.name.includes(ends.endName));
    if (!a || !b) throw new Error("Demo exits not found in Facility POIs");
    const s = nearestNode(network, a.x, a.y, a.z, a.ordinal);
    const e = nearestNode(network, b.x, b.y, b.z, b.ordinal);
    if (s == null || e == null) throw new Error("Failed to snap demo ends to graph");

    // Prefer an illustrative cross-floor beat (via B1) when topology allows —
    // still the same Link graph, not invented edges.
    const mid = this.pickB1Via(network, s, e);
    let res = mid != null ? this.join(network, s, mid, e) : null;
    if (!res) res = astar(network, s, e, {});
    if (!res) throw new Error("No demo path on main component");
    this.path = res.path;
    this.edgeTypes = res.edgeTypes;
    this.metres = res.metres;
    this.legs = buildLegs(network, this.path, this.edgeTypes);
    this.progress = 0;
    return { start: a, end: b };
  }

  private pickB1Via(network: Network, start: number, goal: number) {
    const a = network.nodes[start];
    const b = network.nodes[goal];
    const mx = (a.x + b.x) / 2;
    const mz = (a.z + b.z) / 2;
    let best = -1;
    let bestD = Infinity;
    for (const i of network.mainComponent) {
      const n = network.nodes[i];
      if (Math.abs(n.ordinal + 1) > 0.2) continue;
      const d = Math.hypot(n.x - mx, n.z - mz);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best >= 0 ? best : null;
  }

  private join(network: Network, s: number, mid: number, e: number) {
    const r1 = astar(network, s, mid, {});
    const r2 = astar(network, mid, e, {});
    if (!r1 || !r2) return null;
    return {
      path: [...r1.path, ...r2.path.slice(1)],
      metres: r1.metres + r2.metres,
      edgeTypes: [...r1.edgeTypes, ...r2.edgeTypes],
    };
  }

  sample(network: Network, u = this.progress) {
    if (this.path.length < 2) {
      return { pos: new THREE.Vector3(), tan: new THREE.Vector3(0, 0, 1) };
    }
    const pts = this.path.map((i) => network.nodes[i]);
    const seg: number[] = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z);
      seg.push(d);
      total += d;
    }
    let dist = THREE.MathUtils.clamp(u, 0, 1) * total;
    for (let i = 0; i < seg.length; i++) {
      if (dist <= seg[i] || i === seg.length - 1) {
        const t = seg[i] < 1e-6 ? 0 : dist / seg[i];
        const A = pts[i];
        const B = pts[i + 1];
        const pos = new THREE.Vector3(
          THREE.MathUtils.lerp(A.x, B.x, t),
          THREE.MathUtils.lerp(A.y, B.y, t),
          THREE.MathUtils.lerp(A.z, B.z, t),
        );
        const tan = new THREE.Vector3(B.x - A.x, B.y - A.y, B.z - A.z);
        if (tan.lengthSq() < 1e-8) tan.set(0, 0, 1);
        else tan.normalize();
        return { pos, tan };
      }
      dist -= seg[i];
    }
    const L = pts[pts.length - 1];
    return { pos: new THREE.Vector3(L.x, L.y, L.z), tan: new THREE.Vector3(0, 0, 1) };
  }

  activeLeg() {
    for (const leg of this.legs) if (this.progress <= leg.t1) return leg;
    return this.legs[this.legs.length - 1];
  }

  instruction(lang: "en" | "ja", nearName?: string | null) {
    const leg = this.activeLeg();
    if (!leg) return { title: "", sub: "" };
    return instructionFor(leg, lang, nearName);
  }

  tick(dt: number) {
    if (!this.playing || this.phase !== "travel") return;
    this.progress = Math.min(1, this.progress + dt * this.speed);
    if (this.progress >= 1) this.phase = "arrive";
  }

  remainMetres() {
    return Math.max(0, Math.round(this.metres * (1 - this.progress)));
  }
}
