export type NavNode = {
  id: string;
  x: number;
  y: number;
  z: number;
  ordinal: number;
};

export type NavEdge = {
  a: number;
  b: number;
  metres: number;
  type: number;
  direction: number;
};

export type Network = {
  nodes: NavNode[];
  edges: NavEdge[];
  mainComponent: number[];
};

export type RouteOptions = {
  stepFree?: boolean;
};

function heuristic(nodes: NavNode[], a: number, b: number) {
  const na = nodes[a];
  const nb = nodes[b];
  return Math.hypot(na.x - nb.x, na.y - nb.y, na.z - nb.z);
}

function buildAdj(edges: NavEdge[], stepFree: boolean) {
  const adj: { to: number; cost: number; edge: number }[][] = [];
  edges.forEach((e, ei) => {
    let cost = e.metres;
    if (stepFree) {
      if (e.type === 6) cost *= 50; // stairs heavily penalised
      else if (e.type === 5) cost *= 20;
      else if (e.type === 4 || e.type === 7) cost *= 0.9;
    } else {
      if (e.type === 6) cost *= 1.15;
      if (e.type === 5) cost *= 1.05;
    }
    if (!adj[e.a]) adj[e.a] = [];
    if (!adj[e.b]) adj[e.b] = [];
    if (e.direction === 1 || e.direction === 2) adj[e.a].push({ to: e.b, cost, edge: ei });
    if (e.direction === 1 || e.direction === 3) adj[e.b].push({ to: e.a, cost, edge: ei });
  });
  return adj;
}

export function nearestNode(
  network: Network,
  x: number,
  y: number,
  z: number,
  ordinal?: number,
  maxDist = 80,
) {
  const main = new Set(network.mainComponent);
  let best = -1;
  let bestD = Infinity;
  for (const i of network.mainComponent) {
    const n = network.nodes[i];
    if (ordinal != null && Math.abs(n.ordinal - ordinal) > 0.26) continue;
    const d = Math.hypot(n.x - x, n.y - y, n.z - z);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (best < 0 || bestD > maxDist) return null;
  if (!main.has(best)) return null;
  return best;
}

export function astar(
  network: Network,
  start: number,
  goal: number,
  opts: RouteOptions = {},
): { path: number[]; metres: number; edgeTypes: number[] } | null {
  if (start === goal) return { path: [start], metres: 0, edgeTypes: [] };
  const adj = buildAdj(network.edges, !!opts.stepFree);
  const open = new Set<number>([start]);
  const came = new Map<number, number>();
  const via = new Map<number, number>();
  const gScore = new Map<number, number>([[start, 0]]);
  const fScore = new Map<number, number>([[start, heuristic(network.nodes, start, goal)]]);

  while (open.size) {
    let cur = -1;
    let best = Infinity;
    for (const n of open) {
      const f = fScore.get(n) ?? Infinity;
      if (f < best) {
        best = f;
        cur = n;
      }
    }
    if (cur === goal) {
      const path = [cur];
      const edgeTypes: number[] = [];
      while (came.has(path[0])) {
        const prev = came.get(path[0])!;
        const ei = via.get(path[0]);
        if (ei != null) edgeTypes.unshift(network.edges[ei].type);
        path.unshift(prev);
      }
      return { path, metres: gScore.get(goal) ?? 0, edgeTypes };
    }
    open.delete(cur);
    for (const { to, cost, edge } of adj[cur] || []) {
      const tent = (gScore.get(cur) ?? Infinity) + cost;
      if (tent < (gScore.get(to) ?? Infinity)) {
        came.set(to, cur);
        via.set(to, edge);
        gScore.set(to, tent);
        fScore.set(to, tent + heuristic(network.nodes, to, goal));
        open.add(to);
      }
    }
  }
  return null;
}

export type Leg = {
  t0: number;
  t1: number;
  metresFromStart: number;
  metres: number;
  floor: string;
  ordinal: number;
  kind: "start" | "turn" | "stairs" | "escalator" | "elevator" | "arrive" | "continue";
  bearingChange: number;
};

function floorLabel(ordinal: number) {
  if (Math.abs(ordinal + 1) < 0.15) return "B1";
  if (Math.abs(ordinal + 2) < 0.15) return "B2";
  if (Math.abs(ordinal) < 0.15) return "G";
  if (Math.abs(ordinal - 1) < 0.15) return "1F";
  if (Math.abs(ordinal - 1.5) < 0.2) return "1F";
  if (Math.abs(ordinal + 0.5) < 0.2) return "B1";
  if (Math.abs(ordinal - 0.5) < 0.2) return "G";
  // Mid-level connectors: snap toward nearest named plate
  if (ordinal < -0.5) return "B1";
  if (ordinal < 0.5) return "G";
  return "1F";
}

export function buildLegs(
  network: Network,
  path: number[],
  edgeTypes: number[],
): Leg[] {
  if (path.length < 2) {
    const n = network.nodes[path[0]];
    return [
      {
        t0: 0,
        t1: 1,
        metresFromStart: 0,
        metres: 0,
        floor: floorLabel(n.ordinal),
        ordinal: n.ordinal,
        kind: "arrive",
        bearingChange: 0,
      },
    ];
  }
  const cum = [0];
  for (let i = 1; i < path.length; i++) {
    const a = network.nodes[path[i - 1]];
    const b = network.nodes[path[i]];
    cum.push(cum[i - 1] + Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
  }
  const total = cum[cum.length - 1] || 1;
  const cuts: number[] = [0];
  let prevDir: number | null = null;
  for (let i = 1; i < path.length; i++) {
    const a = network.nodes[path[i - 1]];
    const b = network.nodes[path[i]];
    const type = edgeTypes[i - 1] ?? 1;
    const levelChange = Math.abs(a.ordinal - b.ordinal) > 0.01;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const horiz = Math.hypot(dx, dz);
    let turn = false;
    if (horiz > 0.4 && prevDir != null) {
      const dir = Math.atan2(dz, dx);
      let d = Math.abs(dir - prevDir);
      if (d > Math.PI) d = 2 * Math.PI - d;
      turn = d > (35 * Math.PI) / 180;
    }
    if (horiz > 0.4) prevDir = Math.atan2(dz, dx);
    if (levelChange || turn || type === 4 || type === 5 || type === 6) {
      if (cuts[cuts.length - 1] !== i - 1) cuts.push(i - 1);
      cuts.push(i);
      prevDir = null;
    }
  }
  cuts.push(path.length - 1);
  const uniq = [...new Set(cuts)].sort((a, b) => a - b);
  const legs: Leg[] = [];
  for (let i = 0; i < uniq.length - 1; i++) {
    const i0 = uniq[i];
    const i1 = uniq[i + 1];
    const a = network.nodes[path[i0]];
    const b = network.nodes[path[i1]];
    const type = edgeTypes[Math.min(i0, edgeTypes.length - 1)] ?? 1;
    let kind: Leg["kind"] = "continue";
    if (i === 0) kind = "start";
    else if (type === 6 || Math.abs(a.ordinal - b.ordinal) > 0.01 && type === 6) kind = "stairs";
    else if (type === 5) kind = "escalator";
    else if (type === 4) kind = "elevator";
    else if (Math.abs(a.ordinal - b.ordinal) > 0.01) kind = "stairs";
    else kind = "turn";
    if (i === uniq.length - 2) kind = "arrive";
    legs.push({
      t0: cum[i0] / total,
      t1: cum[i1] / total,
      metresFromStart: cum[i0],
      metres: cum[i1] - cum[i0],
      floor: floorLabel(b.ordinal),
      ordinal: b.ordinal,
      kind,
      bearingChange: 0,
    });
  }
  return legs;
}

export function instructionFor(
  leg: Leg,
  lang: "en" | "ja",
  nearName?: string | null,
): { title: string; sub: string } {
  const dist = `${Math.max(1, Math.round(leg.metres))} m · ${leg.floor}`;
  const near =
    nearName &&
    (lang === "ja" ? `（${nearName}付近）` : ` · near ${nearName}`);
  if (lang === "ja") {
    switch (leg.kind) {
      case "start":
        return { title: "赤い線に沿って進む", sub: dist + (near || "") };
      case "turn":
        return { title: "角を曲がる", sub: dist + (near || "") };
      case "stairs":
        return { title: "階段で階を移動", sub: dist };
      case "escalator":
        return { title: "エスカレーターで階を移動", sub: dist };
      case "elevator":
        return { title: "エレベーターで階を移動", sub: dist };
      case "arrive":
        return { title: "到着", sub: leg.floor };
      default:
        return { title: "直進", sub: dist };
    }
  }
  switch (leg.kind) {
    case "start":
      return { title: "Follow the route", sub: dist + (near || "") };
    case "turn":
      return { title: "Turn at the corner", sub: dist + (near || "") };
    case "stairs":
      return { title: "Take the stairs", sub: dist };
    case "escalator":
      return { title: "Take the escalator", sub: dist };
    case "elevator":
      return { title: "Take the elevator", sub: dist };
    case "arrive":
      return { title: "Arrive", sub: leg.floor };
    default:
      return { title: "Continue ahead", sub: dist };
  }
}
