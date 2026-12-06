/**
 * Walking-graph helpers: trim, connect, shortest path.
 */

/**
 * @typedef {[string, number, number, number, string]} GraphNode
 * id, x, y(level elev), z, level
 * @typedef {[number, number, number, number, number]} GraphEdge
 * aIndex, bIndex, metres, type, oneway (0 both, 1 a→b, -1 b→a)
 */

export const ROUTE_TYPE = {
  1: "passage",
  4: "elevator",
  5: "escalator",
  6: "stairs",
  7: "slope",
};

/** Vertical zero-distance link costs (metres) for routing. */
export function verticalCost(routeType) {
  if (routeType === 6) return 6;
  if (routeType === 5) return 4;
  if (routeType === 4) return 12;
  return 6;
}

/**
 * Dijkstra shortest path.
 * @param {GraphNode[]} nodes
 * @param {GraphEdge[]} edges
 * @param {number} startIdx
 * @param {number} endIdx
 * @param {{ stepFree?: boolean }} [opts]
 */
export function shortestPath(nodes, edges, startIdx, endIdx, opts = {}) {
  const n = nodes.length;
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b, metres, type, oneway] of edges) {
    if (opts.stepFree && (type === 6 || type === 5)) continue; // skip stairs/escalators
    const cost = metres;
    if (oneway === 0 || oneway === 1) adj[a].push([b, cost, type]);
    if (oneway === 0 || oneway === -1) adj[b].push([a, cost, type]);
  }

  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  dist[startIdx] = 0;
  /** @type {[number, number][]} */
  const heap = [[0, startIdx]];
  const push = (d, i) => {
    heap.push([d, i]);
    heap.sort((x, y) => x[0] - y[0]);
  };

  while (heap.length) {
    const [d, u] = heap.shift();
    if (d !== dist[u]) continue;
    if (u === endIdx) break;
    for (const [v, w] of adj[u]) {
      const nd = d + w;
      if (nd < dist[v]) {
        dist[v] = nd;
        prev[v] = u;
        push(nd, v);
      }
    }
  }

  if (!Number.isFinite(dist[endIdx])) {
    return { metres: Infinity, path: [] };
  }
  const path = [];
  for (let cur = endIdx; cur !== -1; cur = prev[cur]) path.push(cur);
  path.reverse();
  return { metres: dist[endIdx], path };
}

/** Largest connected component indices (undirected). */
export function largestComponent(nodeCount, edges) {
  const adj = Array.from({ length: nodeCount }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const seen = new Uint8Array(nodeCount);
  let best = [];
  for (let i = 0; i < nodeCount; i++) {
    if (seen[i]) continue;
    const stack = [i];
    seen[i] = 1;
    const comp = [];
    while (stack.length) {
      const u = stack.pop();
      comp.push(u);
      for (const v of adj[u]) {
        if (!seen[v]) {
          seen[v] = 1;
          stack.push(v);
        }
      }
    }
    if (comp.length > best.length) best = comp;
  }
  return new Set(best);
}

export function nearestNode(
  nodes,
  x,
  z,
  level,
  allowed,
) {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    if (allowed && !allowed.has(i)) continue;
    if (nodes[i][4] !== level && !(level === "G" && (nodes[i][4] === "G"))) continue;
    // allow ordinal mapping: G matches y~0
    const dx = nodes[i][1] - x;
    const dz = nodes[i][3] - z;
    const d = Math.hypot(dx, dz);
    // same display level preference
    const sameLevel =
      nodes[i][4] === level ||
      (level === "G" && (nodes[i][4] === "G" || nodes[i][2] >= -1));
    if (!sameLevel && level === "B1" && nodes[i][4] !== "B1") continue;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { index: best, distance: bestD };
}
