import "./styles/main.css";
import * as THREE from "three";
import {
  StationWorld,
  loadManifest,
  loadNetwork,
  loadPois,
  type Poi,
} from "./scene/StationWorld";
import { FollowCam, planCamera } from "./scene/cameraRig";
import {
  astar,
  buildLegs,
  instructionFor,
  nearestNode,
  type Network,
  type Leg,
} from "./nav/astar";
import { Hud, type HudState } from "./ui/hud";
import { WalkController } from "./nav/walk";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const hudRoot = document.getElementById("hud") as HTMLElement;
const attr = document.getElementById("attr") as HTMLElement;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0xf3f3f3, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3f3f3);

const camera = new THREE.PerspectiveCamera(18, innerWidth / innerHeight, 0.5, 4000);
const world = new StationWorld();
scene.add(world.group);
const follow = new FollowCam();
const hud = new Hud(hudRoot);
const walk = new WalkController(canvas);
walk.bindTouch(hudRoot);

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let network: Network;
let pois: Poi[] = [];
let path: number[] = [];
let edgeTypes: number[] = [];
let legs: Leg[] = [];
let totalMetres = 0;
let lang: "en" | "ja" = "ja";
let mode: HudState["mode"] = "cinematic";
let playing = true;
let progress = 0;
let speed = 1;
let stepFree = false;
let titleT = 0;
let endT = 0;
let phase: "title" | "route" | "end" = "title";
let connectors: {
  kind: string;
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
}[] = [];
let floorH = 4.6;

const labelLayer = document.createElement("div");
labelLayer.className = "label-layer";
hudRoot.appendChild(labelLayer);
const labelEls: { el: HTMLElement; pos: THREE.Vector3; text: string }[] = [];
const _proj = new THREE.Vector3();

function samplePath(u: number) {
  if (path.length < 2) {
    return { pos: new THREE.Vector3(), tan: new THREE.Vector3(0, 0, 1) };
  }
  const pts = path.map((i) => network.nodes[i]);
  const segLens: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(
      pts[i].x - pts[i - 1].x,
      pts[i].y - pts[i - 1].y,
      pts[i].z - pts[i - 1].z,
    );
    segLens.push(d);
    total += d;
  }
  let dist = THREE.MathUtils.clamp(u, 0, 1) * total;
  for (let i = 0; i < segLens.length; i++) {
    if (dist <= segLens[i] || i === segLens.length - 1) {
      const t = segLens[i] < 1e-6 ? 0 : dist / segLens[i];
      const a = pts[i];
      const b = pts[i + 1];
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(a.x, b.x, t),
        THREE.MathUtils.lerp(a.y, b.y, t),
        THREE.MathUtils.lerp(a.z, b.z, t),
      );
      const tan = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z);
      if (tan.lengthSq() < 1e-8) tan.set(0, 0, 1);
      else tan.normalize();
      return { pos, tan };
    }
    dist -= segLens[i];
  }
  const last = pts[pts.length - 1];
  return { pos: new THREE.Vector3(last.x, last.y, last.z), tan: new THREE.Vector3(0, 0, 1) };
}

function findPoi(nameIncludes: string) {
  return pois.find((p) => p.name && p.name.includes(nameIncludes));
}

/** Pick a B1 node between start/end so the film shows a level change. */
function viaBelow(start: number, goal: number): number | null {
  const a = network.nodes[start];
  const b = network.nodes[goal];
  const mx = (a.x + b.x) / 2;
  const mz = (a.z + b.z) / 2;
  let best = -1;
  let bestD = Infinity;
  for (const i of network.mainComponent) {
    const n = network.nodes[i];
    if (Math.abs(n.ordinal + 1) > 0.15) continue;
    const d = Math.hypot(n.x - mx, n.z - mz);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best >= 0 ? best : null;
}

function joinPaths(parts: { path: number[]; metres: number; edgeTypes: number[] }[]) {
  const pathOut: number[] = [];
  const typesOut: number[] = [];
  let metres = 0;
  for (const p of parts) {
    metres += p.metres;
    if (!pathOut.length) {
      pathOut.push(...p.path);
      typesOut.push(...p.edgeTypes);
    } else {
      pathOut.push(...p.path.slice(1));
      typesOut.push(...p.edgeTypes);
    }
  }
  return { path: pathOut, metres, edgeTypes: typesOut };
}

function rebuildRoute() {
  const a = findPoi("丸の内中央");
  const b = findPoi("日本橋");
  const startP = a ?? pois.find((p) => p.floor === "1F")!;
  const endP = b ?? [...pois].reverse().find((p) => p.floor === "1F")!;
  const sIdx = nearestNode(network, startP.x, startP.y, startP.z, startP.ordinal);
  const eIdx = nearestNode(network, endP.x, endP.y, endP.z, endP.ordinal);
  if (sIdx == null || eIdx == null) {
    console.error("Failed to snap demo route");
    return;
  }

  const mid = viaBelow(sIdx, eIdx);
  let res: { path: number[]; metres: number; edgeTypes: number[] } | null = null;
  if (mid != null) {
    const r1 = astar(network, sIdx, mid, { stepFree });
    const r2 = astar(network, mid, eIdx, { stepFree });
    if (r1 && r2) res = joinPaths([r1, r2]);
  }
  if (!res) res = astar(network, sIdx, eIdx, { stepFree });
  if (!res) {
    console.error("No path");
    return;
  }

  path = res.path;
  edgeTypes = res.edgeTypes;
  totalMetres = res.metres;
  legs = buildLegs(network, path, edgeTypes);
  world.setRoute(network.nodes, path, new THREE.Vector2(innerWidth, innerHeight));
  rebuildLabels();
  progress = 0;
  follow.reset();
}

function rebuildLabels() {
  labelLayer.innerHTML = "";
  labelEls.length = 0;
  for (let i = 1; i < path.length; i++) {
    const a = network.nodes[path[i - 1]];
    const b = network.nodes[path[i]];
    if (Math.abs(a.ordinal - b.ordinal) < 0.05) continue;
    const type = edgeTypes[i - 1] ?? 6;
    const text =
      type === 5 ? (lang === "ja" ? "エスカレーター" : "Escalator") : lang === "ja" ? "階段" : "Stairs";
    const el = document.createElement("div");
    el.className = "label3d";
    el.textContent = text;
    el.hidden = true;
    labelLayer.appendChild(el);
    labelEls.push({
      el,
      pos: new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 1.2, (a.z + b.z) / 2),
      text,
    });
  }
  // Named exits as pills
  for (const p of pois) {
    if (!p.name || (!p.name.includes("丸の内") && !p.name.includes("日本橋"))) continue;
    const el = document.createElement("div");
    el.className = "label3d";
    el.textContent = p.name;
    el.hidden = true;
    labelLayer.appendChild(el);
    labelEls.push({ el, pos: new THREE.Vector3(p.x, p.y + 2.2, p.z), text: p.name });
  }
}

function updateLabels(user: THREE.Vector3) {
  for (const L of labelEls) {
    const d = L.pos.distanceTo(user);
    const show = d < 55;
    L.el.hidden = !show;
    if (!show) continue;
    _proj.copy(L.pos).project(camera);
    if (_proj.z > 1) {
      L.el.hidden = true;
      continue;
    }
    const x = (_proj.x * 0.5 + 0.5) * innerWidth;
    const y = (-_proj.y * 0.5 + 0.5) * innerHeight;
    L.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -120%)`;
  }
}

function activeLeg(): Leg {
  for (const leg of legs) {
    if (progress <= leg.t1) return leg;
  }
  return legs[legs.length - 1];
}

function nearName(leg: Leg) {
  const { pos } = samplePath((leg.t0 + leg.t1) / 2);
  let best: Poi | null = null;
  let bestD = 25;
  for (const p of pois) {
    if (!p.name) continue;
    const d = Math.hypot(p.x - pos.x, p.z - pos.z);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best?.name ?? null;
}

function syncHud() {
  const leg = legs.length ? activeLeg() : null;
  const inst = leg ? instructionFor(leg, lang, nearName(leg)) : { title: "", sub: "" };
  const remain = Math.max(0, Math.round(totalMetres * (1 - progress)));
  const showJourney = phase === "route" && mode !== "overview";
  const state: HudState = {
    lang,
    mode,
    // Film: no blocking center splash — micro-title is enough
    titleVisible: false,
    endVisible: phase === "end" && mode === "cinematic" && endT > 1.2,
    floor: leg?.floor ?? "1F",
    instruction: inst.title,
    sub: inst.sub,
    journeyTitle:
      lang === "ja"
        ? "Journey 1  地図 → 丸の内中央口 → 日本橋口"
        : "Journey 1  Map → Marunouchi Central → Nihonbashi",
    remainMetres: remain,
    remainSuffix: "",
    legs,
    progress,
    showJourney,
  };
  hud.render(state);
}

hud.onAction = (a) => {
  if (a === "play") playing = true;
  if (a === "pause") playing = false;
  if (a === "lang") {
    lang = lang === "ja" ? "en" : "ja";
    rebuildLabels();
  }
  if (a === "cine") {
    mode = "cinematic";
    phase = "title";
    titleT = 0;
    endT = 0;
    progress = 0;
    playing = true;
    world.explode = 0;
    walk.enabled = false;
    document.exitPointerLock();
    follow.reset();
  }
  if (a === "walk") {
    mode = "walk";
    phase = "route";
    walk.enabled = true;
    const { pos, tan } = samplePath(progress);
    walk.setStart(pos.x, pos.y, pos.z, Math.atan2(-tan.x, -tan.z));
  }
  if (a === "overview") {
    mode = "overview";
    phase = "end";
    walk.enabled = false;
    world.explode = 1;
  }
  syncHud();
};

async function boot() {
  const manifest = await loadManifest();
  floorH = manifest.floorHeight || 4.6;
  attr.textContent = manifest.attribution;
  network = await loadNetwork();
  pois = await loadPois();
  connectors = await fetch("/data/connectors.json").then((r) => r.json());
  await world.load(manifest);
  rebuildRoute();

  const plan = planCamera(manifest.bbox);
  camera.position.copy(plan.position);
  camera.lookAt(plan.look);
  camera.fov = plan.fov;
  camera.updateProjectionMatrix();

  syncHud();
  (window as unknown as { __APP_READY__?: boolean }).__APP_READY__ = true;

  let last = performance.now();
  let yawOverview = 0;

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let userPos = new THREE.Vector3();

    if (mode === "cinematic") {
      if (phase === "title") {
        titleT += dt;
        // Brief title only — drop into follow quickly (film: ~1s)
        const t = Math.min(1, titleT / 0.9);
        const { pos, tan } = samplePath(0);
        userPos.copy(pos);
        world.setUserAt(pos.x, pos.y, pos.z, dt);
        world.focusOrdinal = network.nodes[path[0]]?.ordinal ?? 1;
        follow.sample(camera, pos, tan, dt, true);
        camera.fov = THREE.MathUtils.lerp(16, follow.fov, t);
        camera.updateProjectionMatrix();
        if (titleT > 1.0) {
          phase = "route";
          progress = 0;
          follow.reset();
        }
      } else if (phase === "route" && playing && !reduced) {
        progress = Math.min(1, progress + dt * 0.055 * speed);
        const { pos, tan } = samplePath(progress);
        userPos.copy(pos);
        world.setUserAt(pos.x, pos.y, pos.z, dt);
        const ni = Math.min(path.length - 1, Math.floor(progress * (path.length - 1)));
        world.focusOrdinal = network.nodes[path[ni]]?.ordinal ?? null;
        const leg = activeLeg();
        // Keep pitch/distance stable — film never re-angles mid-stair
        follow.distance = 42;
        follow.pitch = THREE.MathUtils.degToRad(52);
        if (leg?.kind === "stairs" || leg?.kind === "escalator") {
          follow.distance = 48;
        }
        follow.sample(camera, pos, tan, dt, reduced);
        if (progress >= 1) {
          phase = "end";
          endT = 0;
        }
      } else if (phase === "route") {
        // paused or reduced-motion: hold pose, still show HUD
        const { pos, tan } = samplePath(progress);
        userPos.copy(pos);
        world.setUserAt(pos.x, pos.y, pos.z, dt);
        world.focusOrdinal =
          network.nodes[path[Math.min(path.length - 1, Math.floor(progress * (path.length - 1)))]]
            ?.ordinal ?? null;
        follow.sample(camera, pos, tan, dt, true);
      } else if (phase === "end" && playing) {
        endT += dt;
        yawOverview += dt * 0.12;
        const planP = planCamera(manifest.bbox);
        const r = 180;
        camera.position.set(
          planP.look.x + Math.cos(yawOverview) * r,
          140,
          planP.look.z + Math.sin(yawOverview) * r,
        );
        camera.lookAt(planP.look);
        camera.fov = 16;
        camera.updateProjectionMatrix();
        world.explode = Math.min(1, endT / 2.5);
        world.focusOrdinal = null;
        const { pos } = samplePath(1);
        userPos.copy(pos);
        world.setUserAt(pos.x, pos.y, pos.z, dt);
      }
    } else if (mode === "walk") {
      walk.update(dt, camera);
      userPos.copy(walk.position);
      world.setUserAt(walk.position.x, walk.position.y, walk.position.z, dt);
      world.focusOrdinal = Math.round(walk.position.y / floorH);
      const c = walk.nearestConnector(connectors);
      if (c && walk.keys.has("KeyE")) {
        const d1 = Math.hypot(walk.position.x - c.ax, walk.position.z - c.az);
        if (d1 < 1.5) walk.setStart(c.bx, c.by, c.bz, walk.yaw);
        else walk.setStart(c.ax, c.ay, c.az, walk.yaw);
      }
    } else if (mode === "overview") {
      yawOverview += dt * 0.1;
      const planP = planCamera(manifest.bbox);
      camera.position.set(
        planP.look.x + Math.cos(yawOverview) * 170,
        130,
        planP.look.z + Math.sin(yawOverview) * 170,
      );
      camera.lookAt(planP.look);
      camera.fov = 16;
      camera.updateProjectionMatrix();
      world.explode = 1;
      const { pos } = samplePath(progress);
      userPos.copy(pos);
    }

    world.updateFloorFocus();
    updateLabels(userPos);
    syncHud();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  world.resize(innerWidth, innerHeight);
});

boot().catch((e) => {
  console.error(e);
  attr.textContent = String(e);
});
