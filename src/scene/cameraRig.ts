import * as THREE from "three";

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();
const _curPos = new THREE.Vector3();
const _curLook = new THREE.Vector3();
const _velPos = new THREE.Vector3();
const _velLook = new THREE.Vector3();

/** Critically-damped spring toward target (~0.35 s). */
function damp(cur: THREE.Vector3, vel: THREE.Vector3, target: THREE.Vector3, dt: number, smooth = 0.35) {
  const omega = 2 / Math.max(0.01, smooth);
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur.clone().sub(target);
  const temp = vel.clone().addScaledVector(change, omega).multiplyScalar(dt);
  vel.sub(temp.clone().addScaledVector(change, omega)).multiplyScalar(exp);
  cur.copy(target).add(change.add(temp).multiplyScalar(exp));
}

export class FollowCam {
  fov = 34;
  pitch = THREE.MathUtils.degToRad(52);
  distance = 28;
  lookAhead = 8;
  private inited = false;

  sample(
    camera: THREE.PerspectiveCamera,
    target: THREE.Vector3,
    tangent: THREE.Vector3,
    dt: number,
    reduced: boolean,
  ) {
    const flat = new THREE.Vector3(tangent.x, 0, tangent.z);
    if (flat.lengthSq() < 1e-6) flat.set(0, 0, 1);
    flat.normalize();
    _look.copy(target).addScaledVector(flat, this.lookAhead);
    const back = flat.clone().multiplyScalar(-1);
    _pos.set(
      _look.x + back.x * this.distance * Math.cos(this.pitch),
      _look.y + this.distance * Math.sin(this.pitch),
      _look.z + back.z * this.distance * Math.cos(this.pitch),
    );

    if (!this.inited || reduced) {
      _curPos.copy(_pos);
      _curLook.copy(_look);
      _velPos.set(0, 0, 0);
      _velLook.set(0, 0, 0);
      this.inited = true;
    } else {
      damp(_curPos, _velPos, _pos, dt, 0.35);
      damp(_curLook, _velLook, _look, dt, 0.3);
    }
    camera.position.copy(_curPos);
    camera.lookAt(_curLook);
    camera.fov = this.fov;
    camera.updateProjectionMatrix();
  }

  reset() {
    this.inited = false;
  }
}

export function planCamera(bbox: { minX: number; maxX: number; minZ: number; maxZ: number }) {
  const cx = (bbox.minX + bbox.maxX) / 2;
  const cz = (bbox.minZ + bbox.maxZ) / 2;
  return {
    position: new THREE.Vector3(cx, 420, cz + 1),
    look: new THREE.Vector3(cx, 0, cz),
    fov: 28,
  };
}
