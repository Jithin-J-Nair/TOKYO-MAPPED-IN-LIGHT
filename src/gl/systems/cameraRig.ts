"use client";

import * as THREE from "three";
import { sceneRefs } from "@/lib/store";

const POS_POINTS = [
  new THREE.Vector3(0, 620, 900), // hero bay
  new THREE.Vector3(0, 420, 640),
  new THREE.Vector3(40, 900, 40), // map top-down
  new THREE.Vector3(80, 40, 120), // street level
  new THREE.Vector3(0, 80, 60), // into tower
  new THREE.Vector3(120, 220, 180), // aerial journey
  new THREE.Vector3(40, 140, 90), // concierge venue
  new THREE.Vector3(0, 320, 40), // rise facade
  new THREE.Vector3(0, 360, 200), // bay lookout finale
];

const LOOK_POINTS = [
  new THREE.Vector3(0, 40, 0),
  new THREE.Vector3(0, 60, -40),
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(-20, 30, -40),
  new THREE.Vector3(0, 40, 0),
  new THREE.Vector3(0, 20, 0),
  new THREE.Vector3(0, 30, 0),
  new THREE.Vector3(0, 200, 0),
  new THREE.Vector3(200, 40, 400),
];

const posCurve = new THREE.CatmullRomCurve3(POS_POINTS, false, "catmullrom", 0.5);
const lookCurve = new THREE.CatmullRomCurve3(LOOK_POINTS, false, "catmullrom", 0.5);

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();
const _next = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();

/** Map narrative progress 0–1 to camera t with act weighting. */
export function progressToCameraT(p: number): number {
  // soft ease through acts
  return THREE.MathUtils.clamp(p, 0, 1);
}

export function sampleCamera(progress: number, reduced: boolean) {
  const t = progressToCameraT(progress);
  posCurve.getPointAt(t, _pos);
  lookCurve.getPointAt(t, _look);

  // banking from path curvature
  const t2 = Math.min(t + 0.01, 1);
  posCurve.getPointAt(t2, _next);
  _tan.subVectors(_next, _pos).normalize();
  _right.crossVectors(_tan, _up).normalize();
  const bank = Math.sin(t * Math.PI * 4) * 0.08;
  sceneRefs.cameraBank = reduced ? 0 : bank;

  // FOV breathing — tighter in map mode
  const mapAmount = smoothstep(0.12, 0.22, progress) * (1 - smoothstep(0.3, 0.36, progress));
  sceneRefs.fov = THREE.MathUtils.lerp(45, 32, mapAmount);

  if (reduced) {
    // still compositions per act
    const act = Math.min(6, Math.floor(progress * 7));
    const stillT = act / 6;
    posCurve.getPointAt(stillT, _pos);
    lookCurve.getPointAt(stillT, _look);
  }

  return { position: _pos, lookAt: _look, bank: sceneRefs.cameraBank, fov: sceneRefs.fov };
}

function smoothstep(a: number, b: number, x: number) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function getRouteCameraPreset(route: string) {
  if (route === "concierge") {
    return {
      position: new THREE.Vector3(40, 140, 90),
      lookAt: new THREE.Vector3(0, 30, 0),
      fov: 40,
    };
  }
  if (route.startsWith("work")) {
    return {
      position: new THREE.Vector3(0, 280, 160),
      lookAt: new THREE.Vector3(0, 40, 0),
      fov: 42,
    };
  }
  return {
    position: new THREE.Vector3(0, 420, 640),
    lookAt: new THREE.Vector3(0, 60, -40),
    fov: 45,
  };
}

export { posCurve, lookCurve };
