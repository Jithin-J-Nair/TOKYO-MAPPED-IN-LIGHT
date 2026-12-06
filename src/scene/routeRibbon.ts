import * as THREE from "three";

const ROUTE = 0xe91e63;

/**
 * GPU-reliable route ribbon: white casing tube + magenta core tube.
 * Prefer this over Line2 (linewidth/resolution fails on many GPUs / SwiftShader).
 */
export function buildRouteRibbons(points: THREE.Vector3[]) {
  const group = new THREE.Group();
  group.name = "routeRibbons";
  const cleaned: THREE.Vector3[] = [];
  for (const p of points) {
    const prev = cleaned[cleaned.length - 1];
    if (!prev || prev.distanceToSquared(p) > 0.05) cleaned.push(p);
  }
  if (cleaned.length < 2) return { group, curve: null as THREE.CatmullRomCurve3 | null };

  const curve = new THREE.CatmullRomCurve3(cleaned, false, "catmullrom", 0.12);
  const tubular = Math.min(600, Math.max(48, cleaned.length * 6));
  const radial = 6;

  try {
    const glow = new THREE.Mesh(
      new THREE.TubeGeometry(curve, tubular, 0.78, radial, false),
      new THREE.MeshBasicMaterial({
        color: ROUTE,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    glow.renderOrder = 7;
    glow.name = "routeGlow";

    const casing = new THREE.Mesh(
      new THREE.TubeGeometry(curve, tubular, 0.55, radial, false),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      }),
    );
    casing.renderOrder = 8;
    casing.name = "routeCasing";

    const core = new THREE.Mesh(
      new THREE.TubeGeometry(curve, tubular, 0.3, radial, false),
      new THREE.MeshBasicMaterial({
        color: ROUTE,
        transparent: true,
        opacity: 0.98,
        depthWrite: false,
      }),
    );
    core.renderOrder = 9;
    core.name = "routeCore";

    group.add(glow, casing, core);
  } catch (e) {
    console.warn("TubeGeometry failed, route curve kept for particles", e);
  }
  return { group, curve };
}

/** Magenta vertical ribbon between two points (stairs / escalator). */
export function buildVerticalRibbon(a: THREE.Vector3, b: THREE.Vector3) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const h = Math.abs(a.y - b.y) + 1.8;
  const w = Math.max(2.4, Math.hypot(a.x - b.x, a.z - b.z) * 0.4 + 1.6);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      color: ROUTE,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  mesh.position.copy(mid);
  mesh.lookAt(b.x, mid.y, b.z);
  mesh.renderOrder = 7;

  // White edge casing for the ribbon plane
  const edge = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.35, h + 0.35),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  edge.position.copy(mid);
  edge.lookAt(b.x, mid.y, b.z);
  edge.renderOrder = 6;

  const flow = new THREE.Group();
  const up = b.clone().sub(a);
  if (up.lengthSq() > 1e-6) {
    up.normalize();
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const p = a.clone().lerp(b, t);
      const chev = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.62, 4),
        new THREE.MeshBasicMaterial({
          color: ROUTE,
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
        }),
      );
      chev.position.copy(p);
      chev.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
      chev.userData.phase = i / steps;
      flow.add(chev);
    }
  }
  flow.userData.kind = "flow";
  const wrap = new THREE.Group();
  wrap.userData.kind = "vertical";
  wrap.add(edge, mesh, flow);
  return wrap;
}
