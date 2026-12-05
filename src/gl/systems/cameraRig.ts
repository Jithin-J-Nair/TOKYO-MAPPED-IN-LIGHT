"use client";

import * as THREE from "three";
import { landmarkById } from "@/geo/landmarks";
import { sceneRefs } from "@/lib/store";

type Key = {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  bank?: number;
};

const shibuya = landmarkById("shibuya-crossing")!;
const shinjuku = landmarkById("shinjuku-station")!;
const tower = landmarkById("tokyo-tower")!;
const station = landmarkById("tokyo-station")!;
const ginza = landmarkById("ginza")!;
const roppongi = landmarkById("roppongi-hills")!;
const skytree = landmarkById("tokyo-skytree")!;
const odaiba = landmarkById("odaiba")!;

/** City mass center of the western OSM building extract. */
const WEST_CORE = { x: -3400, z: -700 };

/**
 * Storyboard camera keys in local ENU meters (origin = Tokyo Station).
 * Paths fly real landmark relationships across western Tokyo + skyline markers.
 */
const KEYS: Key[] = [
  // Shot 1 — aerial approach over western corridor toward Shibuya/Shinjuku
  {
    p: 0.0,
    pos: new THREE.Vector3(WEST_CORE.x + 1800, 980, WEST_CORE.z + 2200),
    look: new THREE.Vector3(WEST_CORE.x, 60, WEST_CORE.z),
    fov: 42,
  },
  {
    p: 0.07,
    pos: new THREE.Vector3(WEST_CORE.x + 900, 820, WEST_CORE.z + 1400),
    look: new THREE.Vector3(shibuya.x, 40, shibuya.z),
    fov: 40,
  },
  {
    p: 0.14,
    pos: new THREE.Vector3(shibuya.x + 420, 260, shibuya.z + 620),
    look: new THREE.Vector3(shibuya.x, 28, shibuya.z),
    fov: 38,
  },
  // Shot 2 — street altitude near Shibuya Crossing
  {
    p: 0.2,
    pos: new THREE.Vector3(shibuya.x + 90, 42, shibuya.z + 160),
    look: new THREE.Vector3(shibuya.x, 22, shibuya.z - 40),
    fov: 36,
    bank: 0.03,
  },
  {
    p: 0.26,
    pos: new THREE.Vector3(shibuya.x + 40, 48, shibuya.z + 90),
    look: new THREE.Vector3(shibuya.x - 80, 18, shibuya.z - 60),
    fov: 34,
    bank: -0.03,
  },
  // Shot 3 — orthographic-feeling map over western Tokyo
  {
    p: 0.33,
    pos: new THREE.Vector3(WEST_CORE.x, 3200, WEST_CORE.z + 40),
    look: new THREE.Vector3(WEST_CORE.x, 0, WEST_CORE.z),
    fov: 28,
  },
  {
    p: 0.4,
    pos: new THREE.Vector3(WEST_CORE.x - 200, 3000, WEST_CORE.z - 80),
    look: new THREE.Vector3(WEST_CORE.x, 0, WEST_CORE.z),
    fov: 28,
  },
  // Shot 4 — interior/plan abstraction near Roppongi Hills
  {
    p: 0.47,
    pos: new THREE.Vector3(roppongi.x + 40, 36, roppongi.z + 70),
    look: new THREE.Vector3(roppongi.x, 80, roppongi.z),
    fov: 40,
  },
  {
    p: 0.54,
    pos: new THREE.Vector3(roppongi.x + 20, 48, roppongi.z + 50),
    look: new THREE.Vector3(roppongi.x, 90, roppongi.z),
    fov: 38,
  },
  // Shot 5 — rally arc Shibuya → Shinjuku
  {
    p: 0.62,
    pos: new THREE.Vector3(
      (shibuya.x + shinjuku.x) * 0.5 + 400,
      420,
      (shibuya.z + shinjuku.z) * 0.5 + 200,
    ),
    look: new THREE.Vector3(
      (shibuya.x + shinjuku.x) * 0.5,
      30,
      (shibuya.z + shinjuku.z) * 0.5,
    ),
    fov: 42,
  },
  {
    p: 0.7,
    pos: new THREE.Vector3(shinjuku.x + 280, 360, shinjuku.z + 220),
    look: new THREE.Vector3(shinjuku.x, 40, shinjuku.z),
    fov: 40,
  },
  // Shot 6 — concierge overview: Tower → Station → Ginza
  {
    p: 0.77,
    pos: new THREE.Vector3(tower.x + 600, 520, tower.z + 900),
    look: new THREE.Vector3(
      (tower.x + station.x + ginza.x) / 3,
      40,
      (tower.z + station.z + ginza.z) / 3,
    ),
    fov: 36,
  },
  {
    p: 0.84,
    pos: new THREE.Vector3(station.x - 200, 480, station.z + 700),
    look: new THREE.Vector3(ginza.x, 30, ginza.z),
    fov: 36,
  },
  // Shot 7 — finale rise toward bay / Skytree axis
  {
    p: 0.9,
    pos: new THREE.Vector3(station.x + 400, 900, station.z + 1100),
    look: new THREE.Vector3(skytree.x * 0.35, 120, skytree.z * 0.35),
    fov: 44,
  },
  {
    p: 1.0,
    pos: new THREE.Vector3(odaiba.x * 0.2 + 600, 1100, odaiba.z * 0.35 + 800),
    look: new THREE.Vector3(skytree.x * 0.45, 180, skytree.z * 0.4),
    fov: 44,
  },
];

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

function easeInOut(t: number) {
  return t * t * (3 - 2 * t);
}

function sampleKeys(progress: number) {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  let i = 0;
  while (i < KEYS.length - 1 && KEYS[i + 1].p < p) i++;
  const a = KEYS[i];
  const b = KEYS[Math.min(i + 1, KEYS.length - 1)];
  const span = Math.max(1e-5, b.p - a.p);
  const t = easeInOut(THREE.MathUtils.clamp((p - a.p) / span, 0, 1));
  _pos.lerpVectors(a.pos, b.pos, t);
  _look.lerpVectors(a.look, b.look, t);
  const fov = THREE.MathUtils.lerp(a.fov, b.fov, t);
  const bank = THREE.MathUtils.lerp(a.bank ?? 0, b.bank ?? 0, t);
  return { fov, bank };
}

export function progressToCameraT(p: number): number {
  return THREE.MathUtils.clamp(p, 0, 1);
}

export function sampleCamera(progress: number, reduced: boolean) {
  if (reduced) {
    const mids = [0.07, 0.2, 0.33, 0.47, 0.62, 0.77, 0.92];
    const act = Math.min(6, Math.floor(progress * 7));
    sampleKeys(mids[act]);
    sceneRefs.cameraBank = 0;
    sceneRefs.fov = KEYS.find((k) => k.p >= mids[act])?.fov ?? 42;
    return { position: _pos, lookAt: _look, bank: 0, fov: sceneRefs.fov };
  }

  const { fov, bank } = sampleKeys(progress);
  sceneRefs.cameraBank = bank;
  sceneRefs.fov = fov;
  return { position: _pos, lookAt: _look, bank, fov };
}

export function getRouteCameraPreset(route: string) {
  if (route === "concierge") {
    return {
      position: new THREE.Vector3(tower.x + 600, 520, tower.z + 900),
      lookAt: new THREE.Vector3(
        (tower.x + station.x + ginza.x) / 3,
        40,
        (tower.z + station.z + ginza.z) / 3,
      ),
      fov: 36,
    };
  }
  if (route.startsWith("work")) {
    return {
      position: new THREE.Vector3(station.x + 400, 900, station.z + 1100),
      lookAt: new THREE.Vector3(skytree.x * 0.35, 120, skytree.z * 0.35),
      fov: 42,
    };
  }
  return {
    position: new THREE.Vector3(WEST_CORE.x + 1800, 980, WEST_CORE.z + 2200),
    lookAt: new THREE.Vector3(WEST_CORE.x, 60, WEST_CORE.z),
    fov: 42,
  };
}

const posCurve = {
  getPointAt(t: number, target: THREE.Vector3) {
    sampleKeys(t);
    target.copy(_pos);
    return target;
  },
};
const lookCurve = {
  getPointAt(t: number, target: THREE.Vector3) {
    sampleKeys(t);
    target.copy(_look);
    return target;
  },
};

export { posCurve, lookCurve };
