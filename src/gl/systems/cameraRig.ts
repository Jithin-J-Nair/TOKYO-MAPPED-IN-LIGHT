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

/** Milestone 2 stub keys — replaced with follow-dot rig in later milestones. */
const KEYS: Key[] = [
  { p: 0.0, pos: new THREE.Vector3(0, 900, 0.1), look: new THREE.Vector3(0, 0, 0), fov: 18 },
  { p: 0.08, pos: new THREE.Vector3(0, 900, 0.1), look: new THREE.Vector3(0, 0, 0), fov: 18 },
  { p: 0.16, pos: new THREE.Vector3(40, 260, 90), look: new THREE.Vector3(0, 0, 0), fov: 32 },
  { p: 0.5, pos: new THREE.Vector3(30, 180, 70), look: new THREE.Vector3(0, -4, 0), fov: 34 },
  { p: 0.56, pos: new THREE.Vector3(20, 180, 60), look: new THREE.Vector3(0, -4, 0), fov: 34 },
  { p: 0.88, pos: new THREE.Vector3(10, 120, 40), look: new THREE.Vector3(0, -2, 0), fov: 36 },
  { p: 1.0, pos: new THREE.Vector3(0, 520, 80), look: new THREE.Vector3(0, 0, 0), fov: 28 },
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

export function sampleCamera(progress: number, reduced: boolean) {
  if (reduced) {
    const mids = [0.04, 0.12, 0.25, 0.53, 0.7, 0.95];
    const act = Math.min(mids.length - 1, Math.floor(progress * mids.length));
    sampleKeys(mids[act]);
    sceneRefs.cameraBank = 0;
    sceneRefs.fov = 32;
    return { position: _pos, lookAt: _look, bank: 0, fov: sceneRefs.fov };
  }
  const { fov, bank } = sampleKeys(progress);
  sceneRefs.cameraBank = bank;
  sceneRefs.fov = fov;
  return { position: _pos, lookAt: _look, bank, fov };
}

export function getRouteCameraPreset(route: string) {
  if (route === "explore") {
    return {
      position: new THREE.Vector3(40, 260, 90),
      lookAt: new THREE.Vector3(0, 0, 0),
      fov: 32,
    };
  }
  return {
    position: new THREE.Vector3(0, 900, 0.1),
    lookAt: new THREE.Vector3(0, 0, 0),
    fov: 18,
  };
}

export function progressToCameraT(p: number) {
  return THREE.MathUtils.clamp(p, 0, 1);
}
