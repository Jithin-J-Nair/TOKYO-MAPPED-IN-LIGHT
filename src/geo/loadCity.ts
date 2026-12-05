import { LANDMARKS } from "./landmarks";

export type BuildingRecord = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  yaw: number;
  area: number;
};

export type RouteRecord = {
  id: string;
  from: string;
  to: string;
  points: [number, number][];
  note?: string;
};

export type TokyoCityDataset = {
  meta: {
    crs: string;
    origin: { lat: number; lon: number; name: string };
    source: string;
    attribution: string;
    buildingCount: number;
    coverageNote: string;
    license: string;
  };
  landmarks: typeof LANDMARKS;
  buildings: BuildingRecord[];
  routes: RouteRecord[];
};

let cache: TokyoCityDataset | null = null;

export async function loadTokyoCity(): Promise<TokyoCityDataset> {
  if (cache) return cache;
  const res = await fetch("/data/tokyo-buildings.json", { cache: "force-cache" });
  if (!res.ok) {
    throw new Error(`Failed to load Tokyo building data (${res.status})`);
  }
  const data = (await res.json()) as TokyoCityDataset;
  cache = data;
  return data;
}

/** District index 0–5 from position relative to known landmarks. */
export function districtAt(x: number, z: number): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < LANDMARKS.length; i++) {
    const lm = LANDMARKS[i];
    const d = (lm.x - x) ** 2 + (lm.z - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i % 6;
    }
  }
  return best;
}
