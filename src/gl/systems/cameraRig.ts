"use client";

import * as THREE from "three";
import { sceneRefs } from "@/lib/store";

type Key = {
  p: number;
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  bank?: number;
};

/** Storyboard camera keys — mid-shot poses land inside each act window. */
const KEYS: Key[] = [
  // Shot 1 hero
  { p: 0.0, pos: new THREE.Vector3(0, 280, 528), look: new THREE.Vector3(0, 40, 0), fov: 42 },
  { p: 0.07, pos: new THREE.Vector3(0, 280, 520), look: new THREE.Vector3(0, 40, 0), fov: 42 },
  { p: 0.14, pos: new THREE.Vector3(0, 260, 500), look: new THREE.Vector3(0, 36, -10), fov: 41 },
  // Shot 2 street
  { p: 0.2, pos: new THREE.Vector3(80, 36, 140), look: new THREE.Vector3(0, 24, -20), fov: 38, bank: 0.04 },
  { p: 0.26, pos: new THREE.Vector3(70, 42, 120), look: new THREE.Vector3(0, 20, -30), fov: 36, bank: -0.04 },
  // Shot 3 map
  { p: 0.33, pos: new THREE.Vector3(40, 720, 40), look: new THREE.Vector3(0, 0, 0), fov: 32 },
  { p: 0.4, pos: new THREE.Vector3(30, 700, 30), look: new THREE.Vector3(0, 0, 0), fov: 32 },
  // Shot 4 interior
  { p: 0.47, pos: new THREE.Vector3(8, 28, 36), look: new THREE.Vector3(0, 22, 0), fov: 40 },
  { p: 0.54, pos: new THREE.Vector3(6, 26, 30), look: new THREE.Vector3(0, 20, 0), fov: 40 },
  // Shot 5 rally
  { p: 0.62, pos: new THREE.Vector3(160, 220, 200), look: new THREE.Vector3(0, 20, 0), fov: 44 },
  { p: 0.7, pos: new THREE.Vector3(140, 200, 180), look: new THREE.Vector3(0, 18, 0), fov: 44 },
  // Shot 6 concierge
  { p: 0.77, pos: new THREE.Vector3(50, 120, 90), look: new THREE.Vector3(0, 24, 0), fov: 38 },
  { p: 0.84, pos: new THREE.Vector3(48, 118, 88), look: new THREE.Vector3(0, 24, 0), fov: 38 },
  // Shot 7 finale — rise then bay
  { p: 0.9, pos: new THREE.Vector3(0, 300, 180), look: new THREE.Vector3(0, 40, 80), fov: 45 },
  { p: 1.0, pos: new THREE.Vector3(0, 320, 200), look: new THREE.Vector3(200, 40, 400), fov: 45 },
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

/** Map narrative progress 0–1 to camera t with act weighting. */
export function progressToCameraT(p: number): number {
  return THREE.MathUtils.clamp(p, 0, 1);
}

export function sampleCamera(progress: number, reduced: boolean) {
  if (reduced) {
    // Still mid-shot poses per act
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
      position: new THREE.Vector3(50, 120, 90),
      lookAt: new THREE.Vector3(0, 24, 0),
      fov: 38,
    };
  }
  if (route.startsWith("work")) {
    return {
      position: new THREE.Vector3(0, 300, 180),
      lookAt: new THREE.Vector3(0, 40, 80),
      fov: 42,
    };
  }
  return {
    position: new THREE.Vector3(0, 280, 520),
    lookAt: new THREE.Vector3(0, 40, 0),
    fov: 42,
  };
}

// Keep named exports for any legacy imports of curve objects.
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
