import * as THREE from "three";

const _desired = new THREE.Vector3();
const _look = new THREE.Vector3();
const _flat = new THREE.Vector3();
const _back = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _smoothTan = new THREE.Vector3(0, 0, 1);

/**
 * Rigid follow-cam like the reference film:
 * camera sits on a fixed offset behind the traveler — no spring, no shake.
 * Only a tiny lerp absorbs frame-time spikes.
 */
export class FollowCam {
  /** Narrow FOV = model / diagram feel */
  fov = 18;
  pitch = THREE.MathUtils.degToRad(48);
  distance = 38;
  lookAhead = 2.5;
  lookLift = 1.2;
  private inited = false;

  sample(
    camera: THREE.PerspectiveCamera,
    target: THREE.Vector3,
    tangent: THREE.Vector3,
    dt: number,
    reduced: boolean,
  ) {
    _flat.set(tangent.x, 0, tangent.z);
    if (_flat.lengthSq() < 1e-5) {
      _flat.copy(_smoothTan);
    } else {
      _flat.normalize();
      // gently stabilize heading so corners don't flick
      _smoothTan.lerp(_flat, reduced ? 1 : Math.min(1, dt * 6)).normalize();
      _flat.copy(_smoothTan);
    }

    _look.copy(target).addScaledVector(_flat, this.lookAhead).addScaledVector(_up, this.lookLift);
    _back.copy(_flat).multiplyScalar(-1);
    const cos = Math.cos(this.pitch);
    const sin = Math.sin(this.pitch);
    _desired.set(
      target.x + _back.x * this.distance * cos,
      target.y + this.distance * sin + 2,
      target.z + _back.z * this.distance * cos,
    );

    if (!this.inited || reduced) {
      camera.position.copy(_desired);
      this.inited = true;
    } else {
      // light lock (not a spring) — ~1 frame of smoothing
      camera.position.lerp(_desired, Math.min(1, dt * 14));
    }
    camera.lookAt(_look);
    if (Math.abs(camera.fov - this.fov) > 0.01) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
    }
  }

  reset() {
    this.inited = false;
    _smoothTan.set(0, 0, 1);
  }
}

export function planCamera(bbox: { minX: number; maxX: number; minZ: number; maxZ: number }) {
  const cx = (bbox.minX + bbox.maxX) / 2;
  const cz = (bbox.minZ + bbox.maxZ) / 2;
  return {
    position: new THREE.Vector3(cx, 520, cz + 2),
    look: new THREE.Vector3(cx, 0, cz),
    fov: 16,
  };
}
