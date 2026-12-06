/** A* on the station walking graph. Edge: [a, b, metres, type, oneway]. */

export type GraphNode = [string, number, number, number, string];
export type GraphEdge = [number, number, number, number, number];

export type Graph = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

/** route_type: 1 passage / 4 elevator / 5 escalator / 6 stairs / 7 slope */
const TYPE_ELEVATOR = 4;
const TYPE_ESCALATOR = 5;
const TYPE_STAIRS = 6;
const TYPE_SLOPE = 7;

function heuristic(nodes: GraphNode[], a: number, b: number) {
  const na = nodes[a];
  const nb = nodes[b];
  return Math.hypot(na[1] - nb[1], na[2] - nb[2], na[3] - nb[3]);
}

function buildAdj(edges: GraphEdge[], stepFree: boolean) {
  const adj: { to: number; cost: number; type: number }[][] = [];
  for (const [a, b, metres, type, oneway] of edges) {
    if (stepFree && (type === TYPE_STAIRS || type === TYPE_ESCALATOR)) {
      // Prefer elevators/slopes: heavily penalise stairs/escalators rather than ban
      // so disconnected pairs still resolve when no step-free path exists.
    }
    let cost = metres;
    if (stepFree) {
      if (type === TYPE_STAIRS) cost *= 8;
      else if (type === TYPE_ESCALATOR) cost *= 4;
      else if (type === TYPE_ELEVATOR || type === TYPE_SLOPE) cost *= 0.85;
    }
    if (!adj[a]) adj[a] = [];
    if (!adj[b]) adj[b] = [];
    if (oneway === 0 || oneway === 1) adj[a].push({ to: b, cost, type });
    if (oneway === 0 || oneway === -1) adj[b].push({ to: a, cost, type });
  }
  return adj;
}

export function astar(
  graph: Graph,
  start: number,
  goal: number,
  opts: { stepFree?: boolean } = {},
): { path: number[]; metres: number } | null {
  if (start === goal) return { path: [start], metres: 0 };
  if (start < 0 || goal < 0 || start >= graph.nodes.length || goal >= graph.nodes.length) {
    return null;
  }

  const adj = buildAdj(graph.edges, !!opts.stepFree);
  const open = new Set<number>([start]);
  const came = new Map<number, number>();
  const gScore = new Map<number, number>([[start, 0]]);
  const fScore = new Map<number, number>([
    [start, heuristic(graph.nodes, start, goal)],
  ]);

  while (open.size) {
    let current = -1;
    let best = Infinity;
    for (const n of open) {
      const f = fScore.get(n) ?? Infinity;
      if (f < best) {
        best = f;
        current = n;
      }
    }
    if (current === goal) {
      const path = [current];
      while (came.has(path[0])) path.unshift(came.get(path[0])!);
      return { path, metres: gScore.get(goal) ?? 0 };
    }
    open.delete(current);
    for (const { to, cost } of adj[current] || []) {
      const tentative = (gScore.get(current) ?? Infinity) + cost;
      if (tentative < (gScore.get(to) ?? Infinity)) {
        came.set(to, current);
        gScore.set(to, tentative);
        fScore.set(to, tentative + heuristic(graph.nodes, to, goal));
        open.add(to);
      }
    }
  }
  return null;
}
