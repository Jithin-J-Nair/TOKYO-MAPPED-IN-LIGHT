import * as THREE from "three";
export class WalkController {
  position = new THREE.Vector3();
  yaw = 0;
  eye = 1.6;
  speed = 1.4;
  runSpeed = 2.8;
  radius = 0.35;
  enabled = false;
  readonly keys = new Set<string>();
  private joysticks = { x: 0, y: 0, lookX: 0 };

  constructor(canvas: HTMLCanvasElement) {
    window.addEventListener("keydown", (e) => this.keys.add(e.code));
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    canvas.addEventListener("click", () => {
      if (this.enabled) canvas.requestPointerLock();
    });
    document.addEventListener("mousemove", (e) => {
      if (document.pointerLockElement === canvas) {
        this.yaw -= e.movementX * 0.0025;
      }
    });
  }

  setStart(x: number, y: number, z: number, yaw = 0) {
    this.position.set(x, y, z);
    this.yaw = yaw;
  }

  bindTouch(root: HTMLElement) {
    const wrap = document.createElement("div");
    wrap.className = "joysticks";
    wrap.innerHTML = `<div class="stick left"><i></i></div><div class="stick right"><i></i></div>`;
    root.appendChild(wrap);
    const bind = (el: HTMLElement, kind: "move" | "look") => {
      const knob = el.querySelector("i") as HTMLElement;
      const on = (ev: TouchEvent) => {
        ev.preventDefault();
        const t = ev.touches[0];
        if (!t) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        let dx = (t.clientX - cx) / 40;
        let dy = (t.clientY - cy) / 40;
        dx = Math.max(-1, Math.min(1, dx));
        dy = Math.max(-1, Math.min(1, dy));
        knob.style.transform = `translate(${dx * 20}px, ${dy * 20}px)`;
        if (kind === "move") {
          this.joysticks.x = dx;
          this.joysticks.y = -dy;
        } else this.joysticks.lookX = dx;
      };
      const clear = () => {
        knob.style.transform = "";
        if (kind === "move") {
          this.joysticks.x = 0;
          this.joysticks.y = 0;
        } else this.joysticks.lookX = 0;
      };
      el.addEventListener("touchstart", on, { passive: false });
      el.addEventListener("touchmove", on, { passive: false });
      el.addEventListener("touchend", clear);
    };
    bind(wrap.querySelector(".left") as HTMLElement, "move");
    bind(wrap.querySelector(".right") as HTMLElement, "look");
  }

  update(dt: number, camera: THREE.PerspectiveCamera) {
    if (!this.enabled) return;
    this.yaw -= this.joysticks.lookX * dt * 2.2;
    const run = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const sp = (run ? this.runSpeed : this.speed) * dt;
    let mx = this.joysticks.x;
    let mz = this.joysticks.y;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) mz += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) mz -= 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) mx -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) mx += 1;
    const len = Math.hypot(mx, mz) || 1;
    mx /= len;
    mz /= len;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.position.addScaledVector(forward, mz * sp);
    this.position.addScaledVector(right, mx * sp);
    camera.position.set(this.position.x, this.position.y + this.eye, this.position.z);
    camera.lookAt(
      this.position.x - Math.sin(this.yaw),
      this.position.y + this.eye,
      this.position.z - Math.cos(this.yaw),
    );
    camera.fov = 60;
    camera.updateProjectionMatrix();
  }

  nearestConnector(
    connectors: { ax: number; ay: number; az: number; bx: number; by: number; bz: number; kind: string }[],
    maxDist = 1.2,
  ) {
    let best: (typeof connectors)[0] | null = null;
    let bestD = maxDist;
    for (const c of connectors) {
      const d1 = Math.hypot(this.position.x - c.ax, this.position.y - c.ay, this.position.z - c.az);
      const d2 = Math.hypot(this.position.x - c.bx, this.position.y - c.by, this.position.z - c.bz);
      const d = Math.min(d1, d2);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }
}
