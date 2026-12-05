/// <reference lib="webworker" />

export type CityGenRequest = {
  type: "generate";
  seed: number;
  maxBuildings: number;
};

export type CityGenResult = {
  type: "result";
  count: number;
  positions: Float32Array;
  heights: Float32Array;
  districts: Float32Array;
  seeds: Float32Array;
  progress: number;
};

export type DistrictId = 0 | 1 | 2 | 3 | 4 | 5;
// Bay=0, Shiba=1, Roppongi=2, Core=3, Azabu=4, Akasaka=5

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise2(x: number, z: number, rand: () => number, table: number[]) {
  const xi = Math.floor(x) & 255;
  const zi = Math.floor(z) & 255;
  const xf = x - Math.floor(x);
  const zf = z - Math.floor(z);
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const aa = table[xi + table[zi]];
  const ab = table[xi + table[(zi + 1) & 255]];
  const ba = table[(xi + 1) & 255 + table[zi]];
  const bb = table[(xi + 1) & 255 + table[(zi + 1) & 255]];
  // simplify with rand-free hash
  void rand;
  void aa;
  void ab;
  void ba;
  void bb;
  const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return h - Math.floor(h);
}

function districtAt(x: number, z: number): DistrictId {
  // stylized districts over ~2.4km
  if (x > 200 && z > 200) return 0; // Bay SE
  if (x > 100 && z < -150) return 1; // Shiba / tower
  if (Math.abs(x) < 180 && Math.abs(z) < 180) {
    if (Math.abs(x) < 40 && Math.abs(z) < 40) return 3; // Core tower
    return 2; // Roppongi
  }
  if (x < -150) return 4; // Azabu
  return 5; // Akasaka
}

function heightMult(d: DistrictId): number {
  return [0.35, 0.7, 1.35, 1.8, 0.85, 1.0][d];
}

self.onmessage = (ev: MessageEvent<CityGenRequest>) => {
  if (ev.data.type !== "generate") return;
  const { seed, maxBuildings } = ev.data;
  const rand = mulberry32(seed);
  const table = new Array(256).fill(0).map((_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [table[i], table[j]] = [table[j], table[i]];
  }

  const spacing = 28;
  const half = 1200;
  const positions: number[] = [];
  const heights: number[] = [];
  const districts: number[] = [];
  const seeds: number[] = [];

  let count = 0;
  const cells: { x: number; z: number }[] = [];
  for (let x = -half; x <= half; x += spacing) {
    for (let z = -half; z <= half; z += spacing) {
      cells.push({ x, z });
    }
  }

  // shuffle for progressive feel
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }

  for (const cell of cells) {
    if (count >= maxBuildings) break;
    const jx = (rand() - 0.5) * spacing * 0.55;
    const jz = (rand() - 0.5) * spacing * 0.55;
    const x = cell.x + jx;
    const z = cell.z + jz;

    // carve streets: skip near major axes
    const street =
      Math.abs(x % 140) < 16 ||
      Math.abs(z % 140) < 16 ||
      Math.abs(x) < 10 ||
      Math.abs(z) < 10;
    if (street && rand() > 0.08) continue;

    const d = districtAt(x, z);
    const n =
      valueNoise2(x * 0.01, z * 0.01, rand, table) * 0.55 +
      valueNoise2(x * 0.03, z * 0.03, rand, table) * 0.45;
    let h = (18 + n * 160) * heightMult(d) * (0.7 + rand() * 0.6);

    // Hero Atlas tower
    if (Math.hypot(x, z) < 35) {
      h = 280 + rand() * 40;
      // force district Core
    }

    // Lattice landmark (Tokyo Tower stylized) in Shiba
    if (d === 1 && Math.hypot(x - 280, z + 320) < 40) {
      h = 220 + rand() * 30;
    }

    if (h < 12) continue;

    positions.push(x, 0, z);
    heights.push(h);
    districts.push(Math.hypot(x, z) < 35 ? 3 : d);
    seeds.push(rand());
    count++;

    if (count % 400 === 0) {
      (self as DedicatedWorkerGlobalScope).postMessage({
        type: "progress",
        progress: count / maxBuildings,
      });
    }
  }

  const pos = new Float32Array(positions);
  const ht = new Float32Array(heights);
  const dist = new Float32Array(districts);
  const sd = new Float32Array(seeds);

  const result: CityGenResult = {
    type: "result",
    count,
    positions: pos,
    heights: ht,
    districts: dist,
    seeds: sd,
    progress: 1,
  };

  (self as DedicatedWorkerGlobalScope).postMessage(result, [
    pos.buffer,
    ht.buffer,
    dist.buffer,
    sd.buffer,
  ]);
};
