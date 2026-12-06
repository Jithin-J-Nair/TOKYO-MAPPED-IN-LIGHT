import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type FloorDef = { id: string; ordinal: number; y: number };

/**
 * Blueprint explorer: orbit + pan (mouse), scroll zoom to whole station,
 * WASD / arrows move on the active floor, Q/E or [/] change floors.
 */
export class Explorer {
  controls: OrbitControls;
  position = new THREE.Vector3();
  focusOrdinal = 1;
  targetOrdinal = 1;
  floors: FloorDef[] = [];
  speed = 22;
  runSpeed = 48;
  enabled = true;
  readonly keys = new Set<string>();
  private moving = false;

  constructor(
    private camera: THREE.PerspectiveCamera,
    canvas: HTMLCanvasElement,
  ) {
    this.controls = new OrbitControls(camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.screenSpacePanning = true;
    this.controls.enableZoom = true;
    this.controls.zoomSpeed = 1.15;
    this.controls.rotateSpeed = 0.55;
    this.controls.panSpeed = 0.9;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 1400;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minPolarAngle = 0.05;

    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;
      this.keys.add(e.code);
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
  }

  setFloors(floors: FloorDef[]) {
    this.floors = [...floors].sort((a, b) => a.ordinal - b.ordinal);
  }

  setStart(x: number, y: number, z: number, ordinal: number) {
    this.position.set(x, y, z);
    this.focusOrdinal = ordinal;
    this.targetOrdinal = ordinal;
    this.controls.target.copy(this.position);
  }

  /** Frame the whole station bbox — zoomed-out blueprint view. */
  frameStation(bbox: { minX: number; maxX: number; minZ: number; maxZ: number }, y = 0) {
    const cx = (bbox.minX + bbox.maxX) / 2;
    const cz = (bbox.minZ + bbox.maxZ) / 2;
    const span = Math.max(bbox.maxX - bbox.minX, bbox.maxZ - bbox.minZ);
    this.position.set(cx, y, cz);
    this.controls.target.set(cx, y, cz);
    const dist = Math.max(180, span * 0.85);
    this.camera.position.set(cx + dist * 0.35, dist * 0.72, cz + dist * 0.55);
    this.camera.fov = 28;
    this.camera.near = 1;
    this.camera.far = Math.max(4000, dist * 6);
    this.camera.updateProjectionMatrix();
    this.controls.update();
  }

  floorUp() {
    const next = this.floors.find((f) => f.ordinal > this.targetOrdinal + 0.05);
    if (next) {
      this.targetOrdinal = next.ordinal;
      this.nudgeCameraForFloorChange(1);
    }
  }

  floorDown() {
    const prev = [...this.floors].reverse().find((f) => f.ordinal < this.targetOrdinal - 0.05);
    if (prev) {
      this.targetOrdinal = prev.ordinal;
      this.nudgeCameraForFloorChange(-1);
    }
  }

  /** Small cinematic nudge when changing subway ↔ upstairs layers. */
  private nudgeCameraForFloorChange(dir: number) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.y += dir * 8;
    offset.multiplyScalar(1.04);
    this.camera.position.copy(this.controls.target).add(offset);
  }

  /** 0 nearby → 1 fully zoomed out over the station */
  zoomOutAmount(bboxSpan: number) {
    const d = this.camera.position.distanceTo(this.controls.target);
    return THREE.MathUtils.clamp((d - 40) / Math.max(120, bboxSpan * 0.7), 0, 1);
  }

  update(dt: number) {
    if (!this.enabled) return;

    if (this.keys.has("KeyQ") || this.keys.has("BracketLeft") || this.keys.has("PageDown")) {
      if (!this.moving) {
        this.floorDown();
        this.moving = true;
      }
    } else if (this.keys.has("KeyE") || this.keys.has("BracketRight") || this.keys.has("PageUp")) {
      if (!this.moving) {
        this.floorUp();
        this.moving = true;
      }
    } else {
      this.moving = false;
    }

    // Smooth floor height transition
    const floor = this.floors.find((f) => Math.abs(f.ordinal - this.targetOrdinal) < 0.05);
    const targetY = floor?.y ?? this.position.y;
    this.position.y = THREE.MathUtils.damp(this.position.y, targetY, 6, dt);
    this.focusOrdinal = THREE.MathUtils.damp(this.focusOrdinal, this.targetOrdinal, 6, dt);

    const run = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const sp = (run ? this.runSpeed : this.speed) * dt;
    let mx = 0;
    let mz = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) mz -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) mz += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) mx -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) mx += 1;

    if (mx || mz) {
      const len = Math.hypot(mx, mz) || 1;
      mx /= len;
      mz /= len;
      // Move relative to camera yaw on XZ
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1);
      else forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      this.position.addScaledVector(right, mx * sp);
      this.position.addScaledVector(forward, -mz * sp);
      this.controls.target.lerp(this.position, Math.min(1, dt * 10));
    } else {
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.position.y, 6, dt);
    }

    this.controls.update();
  }
}
