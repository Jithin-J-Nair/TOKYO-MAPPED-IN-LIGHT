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
renderer.setClearColor(0xf4f2ec, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f2ec);
scene.fog = new THREE.Fog(0xf4f2ec, 80, 520);

const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.2, 2000);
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
let progress = 0; // 0..1 along route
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
      const tan = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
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

function rebuildRoute() {
  const a = findPoi("丸の内中央");
  const b = findPoi("日本橋");
  if (!a || !b) {
    console.warn("Named exits not found; using first/last POIs on 1F");
  }
  const startP = a ?? pois.find((p) => p.floor === "1F")!;
  const endP = b ?? [...pois].reverse().find((p) => p.floor === "1F")!;
  const sIdx = nearestNode(network, startP.x, startP.y, startP.z, startP.ordinal);
  const eIdx = nearestNode(network, endP.x, endP.y, endP.z, endP.ordinal);
  if (sIdx == null || eIdx == null) {
    console.error("Failed to snap demo route");
    return;
  }
  const res = astar(network, sIdx, eIdx, { stepFree });
  if (!res) {
    console.error("No path");
    return;
  }
  path = res.path;
  edgeTypes = res.edgeTypes;
  totalMetres = res.metres;
  legs = buildLegs(network, path, edgeTypes);
  world.setRoute(network.nodes, path, new THREE.Vector2(innerWidth, innerHeight));
  progress = 0;
  follow.reset();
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
  const inst = leg
    ? instructionFor(leg, lang, nearName(leg))
    : { title: "", sub: "" };
  const remain = Math.max(0, Math.round(totalMetres * (1 - progress)));
  const state: HudState = {
    lang,
    mode,
    titleVisible: phase === "title",
    endVisible: phase === "end",
    floor: leg?.floor ?? "1F",
    instruction: inst.title,
    sub: inst.sub,
    journeyTitle:
      lang === "ja"
        ? "Journey 1  地図 → 丸の内中央口 → 日本橋口"
        : "Journey 1  Map → Marunouchi Central → Nihonbashi",
    remainLabel: "",
    remainMetres: remain,
    legs,
    progress,
    playing,
  };
  hud.render(state);
}

hud.onAction = (a) => {
  if (a === "play") playing = true;
  if (a === "pause") playing = false;
  if (a === "lang") lang = lang === "ja" ? "en" : "ja";
  if (a === "stepfree") {
    stepFree = !stepFree;
    rebuildRoute();
  }
  if (a === "explode") world.explode = world.explode > 0.1 ? 0 : 1;
  if (a === "cine") {
    mode = "cinematic";
    phase = "title";
    titleT = 0;
    progress = 0;
    playing = true;
    walk.enabled = false;
    document.exitPointerLock();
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
  }
  if (a === "record") startRecording();
  syncHud();
};

function startRecording() {
  const stream = canvas.captureStream(60);
  const rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9" });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tokyo-station-nav.webm";
    a.click();
  };
  rec.start();
  setTimeout(() => rec.stop(), 8000);
}

async function boot() {
  const manifest = await loadManifest();
  attr.textContent = manifest.attribution;
  network = await loadNetwork();
  pois = await loadPois();
  connectors = await fetch("/data/connectors.json").then((r) => r.json());
  await world.load(manifest);
  await world.loadConnectors();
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

    if (mode === "cinematic" && playing && !reduced) {
      if (phase === "title") {
        titleT += dt;
        // tilt from plan into 3D
        const t = Math.min(1, titleT / 2.2);
        const planP = planCamera(manifest.bbox);
        camera.position.lerpVectors(
          planP.position,
          new THREE.Vector3(planP.look.x + 40, 60, planP.look.z + 80),
          t * t * (3 - 2 * t),
        );
        camera.lookAt(planP.look);
        camera.fov = THREE.MathUtils.lerp(28, 34, t);
        camera.updateProjectionMatrix();
        if (titleT > 2.4) {
          phase = "route";
          progress = 0;
        }
      } else if (phase === "route") {
        // ~0.09 progress / sec at 1x ≈ 11 s for full route demo pacing
        progress = Math.min(1, progress + dt * 0.07 * speed);
        const { pos, tan } = samplePath(progress);
        world.setUserAt(pos.x, pos.y, pos.z);
        world.focusOrdinal = network.nodes[path[Math.floor(progress * (path.length - 1))]]?.ordinal ?? null;
        // lift camera more on vertical segments
        const leg = activeLeg();
        follow.distance = leg?.kind === "stairs" || leg?.kind === "escalator" ? 36 : 28;
        follow.pitch = THREE.MathUtils.degToRad(
          leg?.kind === "stairs" || leg?.kind === "escalator" ? 42 : 52,
        );
        follow.sample(camera, pos, tan, dt, reduced);
        if (progress >= 1) {
          phase = "end";
          endT = 0;
        }
      } else if (phase === "end") {
        endT += dt;
        yawOverview += dt * 0.15;
        const planP = planCamera(manifest.bbox);
        const r = 160;
        camera.position.set(
          planP.look.x + Math.cos(yawOverview) * r,
          120,
          planP.look.z + Math.sin(yawOverview) * r,
        );
        camera.lookAt(planP.look);
        camera.fov = 32;
        camera.updateProjectionMatrix();
        world.explode = Math.min(1, endT / 3);
        world.focusOrdinal = null;
      }
    } else if (mode === "walk") {
      walk.update(dt, camera);
      world.setUserAt(walk.position.x, walk.position.y, walk.position.z);
      world.focusOrdinal =
        Math.round(walk.position.y / manifest.floorHeight) === -1
          ? -1
          : walk.position.y > 2
            ? 1
            : 0;
      const c = walk.nearestConnector(connectors);
      if (c && walk.keys.has("KeyE")) {
        const d1 = Math.hypot(walk.position.x - c.ax, walk.position.z - c.az);
        if (d1 < 1.5) walk.setStart(c.bx, c.by, c.bz, walk.yaw);
        else walk.setStart(c.ax, c.ay, c.az, walk.yaw);
      }
    } else if (mode === "overview") {
      yawOverview += dt * 0.12;
      const planP = planCamera(manifest.bbox);
      camera.position.set(
        planP.look.x + Math.cos(yawOverview) * 150,
        110,
        planP.look.z + Math.sin(yawOverview) * 150,
      );
      camera.lookAt(planP.look);
    }

    world.updateFloorFocus(dt);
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
