/// <reference lib="webworker" />

export type BuildingIn = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  yaw: number;
};

export type CityGenRequest = {
  type: "generate";
  buildings: BuildingIn[];
  maxBuildings: number;
};

export type CityGenResult = {
  type: "result";
  count: number;
  positions: Float32Array;
  heights: Float32Array;
  districts: Float32Array;
  seeds: Float32Array;
  widths: Float32Array;
  depths: Float32Array;
  yaws: Float32Array;
  progress: number;
};

function districtAt(x: number, z: number): number {
  // Spatial bins over western Tokyo ENU (meters from Tokyo Station).
  if (x < -5200 && z < -1500) return 0; // Shibuya
  if (x < -5200 && z >= -1500) return 1; // Shinjuku / Meiji
  if (x < -2500 && z < -1500) return 2; // Roppongi / Tower corridor
  if (x < -800) return 3; // Imperial / west-central
  if (z > 800) return 4; // North / Akihabara approach
  return 5; // South-central / Ginza approach
}

function seedFrom(x: number, z: number, h: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233 + h * 0.13) * 43758.5453;
  return s - Math.floor(s);
}

self.onmessage = (ev: MessageEvent<CityGenRequest>) => {
  if (ev.data.type !== "generate") return;
  const { buildings, maxBuildings } = ev.data;

  // Prefer tallest / largest first so tier caps keep skyline character.
  const ranked = buildings
    .slice()
    .sort((a, b) => b.h * Math.sqrt(b.w * b.d) - a.h * Math.sqrt(a.w * a.d));
  const take = ranked.slice(0, Math.max(0, maxBuildings));

  const count = take.length;
  const positions = new Float32Array(count * 3);
  const heights = new Float32Array(count);
  const districts = new Float32Array(count);
  const seeds = new Float32Array(count);
  const widths = new Float32Array(count);
  const depths = new Float32Array(count);
  const yaws = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const b = take[i];
    positions[i * 3] = b.x;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = b.z;
    heights[i] = b.h;
    districts[i] = districtAt(b.x, b.z);
    seeds[i] = seedFrom(b.x, b.z, b.h);
    widths[i] = Math.max(4, b.w);
    depths[i] = Math.max(4, b.d);
    yaws[i] = b.yaw;
    if (i > 0 && i % 500 === 0) {
      (self as DedicatedWorkerGlobalScope).postMessage({
        type: "progress",
        progress: i / count,
      });
    }
  }

  const result: CityGenResult = {
    type: "result",
    count,
    positions,
    heights,
    districts,
    seeds,
    widths,
    depths,
    yaws,
    progress: 1,
  };

  (self as DedicatedWorkerGlobalScope).postMessage(result, [
    positions.buffer,
    heights.buffer,
    districts.buffer,
    seeds.buffer,
    widths.buffer,
    depths.buffer,
    yaws.buffer,
  ]);
};
