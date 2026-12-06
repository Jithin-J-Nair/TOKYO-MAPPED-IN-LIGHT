/** Split a walking path into instruction steps at level changes and sharp turns. */

export type GraphNode = [string, number, number, number, string];

export type RouteStep = {
  index: number;
  /** 0–1 along the route */
  t0: number;
  t1: number;
  level: string;
  kind: "start" | "turn" | "level-down" | "level-up" | "arrive";
  /** Approximate metres from route start to step start */
  metresFromStart: number;
};

const TURN_RAD = (35 * Math.PI) / 180;

function cumulativeMetres(nodes: GraphNode[], path: number[]) {
  const cum = [0];
  for (let i = 1; i < path.length; i++) {
    const a = nodes[path[i - 1]];
    const b = nodes[path[i]];
    const dx = b[1] - a[1];
    const dy = b[2] - a[2];
    const dz = b[3] - a[3];
    cum.push(cum[i - 1] + Math.hypot(dx, dy, dz));
  }
  return cum;
}

export function buildRouteSteps(
  nodes: GraphNode[],
  path: number[],
): RouteStep[] {
  if (path.length < 2) return [];
  const cum = cumulativeMetres(nodes, path);
  const total = cum[cum.length - 1] || 1;
  const steps: RouteStep[] = [];

  steps.push({
    index: 0,
    t0: 0,
    t1: 0,
    level: nodes[path[0]][4],
    kind: "start",
    metresFromStart: 0,
  });

  let prevDir: number | null = null;
  for (let i = 1; i < path.length; i++) {
    const a = nodes[path[i - 1]];
    const b = nodes[path[i]];
    const dx = b[1] - a[1];
    const dz = b[3] - a[3];
    const horiz = Math.hypot(dx, dz);
    const levelChange = a[4] !== b[4];

    if (levelChange) {
      steps.push({
        index: i,
        t0: cum[i] / total,
        t1: cum[i] / total,
        level: b[4],
        kind: b[2] < a[2] ? "level-down" : "level-up",
        metresFromStart: cum[i],
      });
      prevDir = null;
      continue;
    }

    if (horiz < 0.5) continue;
    const dir = Math.atan2(dz, dx);
    if (prevDir != null) {
      let d = Math.abs(dir - prevDir);
      if (d > Math.PI) d = 2 * Math.PI - d;
      if (d > TURN_RAD) {
        steps.push({
          index: i,
          t0: cum[i] / total,
          t1: cum[i] / total,
          level: b[4],
          kind: "turn",
          metresFromStart: cum[i],
        });
      }
    }
    prevDir = dir;
  }

  steps.push({
    index: path.length - 1,
    t0: 1,
    t1: 1,
    level: nodes[path[path.length - 1]][4],
    kind: "arrive",
    metresFromStart: total,
  });

  // Assign t1 so each step spans until the next
  for (let i = 0; i < steps.length - 1; i++) {
    steps[i].t1 = steps[i + 1].t0;
  }
  return steps;
}

export function activeStepIndex(steps: RouteStep[], u: number) {
  if (!steps.length) return 0;
  for (let i = 0; i < steps.length; i++) {
    if (u < steps[i].t1 || i === steps.length - 1) return i;
  }
  return steps.length - 1;
}

export function findLevelChangePoint(
  nodes: GraphNode[],
  path: number[],
): { x: number; y: number; z: number } | null {
  for (let i = 1; i < path.length; i++) {
    const a = nodes[path[i - 1]];
    const b = nodes[path[i]];
    if (a[4] !== b[4]) {
      return {
        x: (a[1] + b[1]) / 2,
        y: (a[2] + b[2]) / 2,
        z: (a[3] + b[3]) / 2,
      };
    }
  }
  return null;
}
