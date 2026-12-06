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

const KEYS: Key[] = [
  { p: 0.0, pos: new THREE.Vector3(0, 900, 0.1), look: new THREE.Vector3(0, 0, 0), fov: 18 },
  { p: 0.08, pos: new THREE.Vector3(0, 900, 0.1), look: new THREE.Vector3(0, 0, 0), fov: 18 },
  { p: 0.16, pos: new THREE.Vector3(40, 260, 90), look: new THREE.Vector3(0, 0, 0), fov: 32 },
  { p: 0.5, pos: new THREE.Vector3(20, 180, 60), look: new THREE.Vector3(0, -5, 0), fov: 34 },
  { p: 0.56, pos: new THREE.Vector3(20, 180, 60), look: new THREE.Vector3(0, -5, 0), fov: 34 },
  { p: 0.88, pos: new THREE.Vector3(10, 120, 40), look: new THREE.Vector3(0, -2, 0), fov: 36 },
  // Pull-out: rise to 520 m with a slow ~25° yaw, look at station core
  {
    p: 1.0,
    pos: new THREE.Vector3(
      180 * Math.sin(THREE.MathUtils.degToRad(25)),
      520,
      -80 + 180 * Math.cos(THREE.MathUtils.degToRad(25)),
    ),
    look: new THREE.Vector3(0, -4, -100),
    fov: 28,
  },
];

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();
const _tmp = new THREE.Vector3();
const _tan = new THREE.Vector3();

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

/** Orbit offset: pitch 50°, distance 70 m. */
function followDot(distance = 70, pitchDeg = 50) {
  const dot = sceneRefs.dotPosition;
  const tan = sceneRefs.dotTangent;
  if (!dot) return null;
  _look.set(dot.x, dot.y, dot.z);
  if (tan) {
    _tan.set(tan.x, 0, tan.z).normalize();
    _look.addScaledVector(_tan, 8);
  }
  const pitch = THREE.MathUtils.degToRad(pitchDeg);
  // Camera behind the look-ahead along -tangent on XZ, elevated
  if (tan) {
    _tmp.set(-_tan.x, 0, -_tan.z).normalize();
  } else {
    _tmp.set(0.4, 0, 0.9).normalize();
  }
  _pos.set(
    _look.x + _tmp.x * distance * Math.cos(pitch),
    _look.y + distance * Math.sin(pitch),
    _look.z + _tmp.z * distance * Math.cos(pitch),
  );
  return { fov: 36, bank: 0 };
}

export function sampleCamera(progress: number, reduced: boolean) {
  const follow =
    sceneRefs.dotActive &&
    progress >= 0.16 &&
    progress < 0.88 &&
    !(progress >= 0.5 && progress < 0.56);

  if (follow && !reduced) {
    const r = followDot(70, 50);
    if (r) {
      sceneRefs.cameraBank = 0;
      sceneRefs.fov = r.fov;
      return { position: _pos, lookAt: _look, bank: 0, fov: r.fov };
    }
  }

  if (reduced) {
    const mids = [0.04, 0.12, 0.25, 0.53, 0.7, 0.95];
    const act = Math.min(mids.length - 1, Math.floor(progress * mids.length));
    sampleKeys(mids[act]);
    sceneRefs.cameraBank = 0;
    sceneRefs.fov = 32;
    return { position: _pos, lookAt: _look, bank: 0, fov: sceneRefs.fov };
  }

  // Bridge pull-up 0.50–0.56
  if (progress >= 0.5 && progress < 0.56) {
    sampleKeys(progress);
    _pos.set(30, 180, 70);
    _look.set(0, -5, 0);
    sceneRefs.fov = 34;
    return { position: _pos, lookAt: _look, bank: 0, fov: 34 };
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
