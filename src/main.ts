import "./styles/main.css";
import * as THREE from "three";
import gsap from "gsap";
import {
  StationWorld,
  loadManifest,
  loadNetwork,
  loadPois,
  type Poi,
} from "./scene/StationWorld";
import { FollowCam, planPose } from "./scene/cameraRig";
import { JourneyController } from "./nav/journey";
import type { Network } from "./nav/astar";
import { Hud, type HudState } from "./ui/hud";
import { Explorer } from "./nav/explorer";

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
renderer.setClearColor(0xece8e1, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xece8e1);

const camera = new THREE.PerspectiveCamera(22, innerWidth / innerHeight, 0.5, 5000);
const world = new StationWorld();
scene.add(world.group);
const follow = new FollowCam();
const journey = new JourneyController();
const hud = new Hud(hudRoot);
const explorer = new Explorer(camera, canvas);
explorer.enabled = false;

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let network: Network;
let pois: Poi[] = [];
let lang: "en" | "ja" = "ja";
let mode: HudState["mode"] = "journey";
let manifestBBox = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };

const labelLayer = document.createElement("div");
labelLayer.className = "label-layer";
hudRoot.appendChild(labelLayer);
const labels: { el: HTMLElement; pos: THREE.Vector3 }[] = [];
const _proj = new THREE.Vector3();

function nearName() {
  const leg = journey.activeLeg();
  if (!leg) return null;
  const { pos } = journey.sample(network, (leg.t0 + leg.t1) / 2);
  let best: Poi | null = null;
  let bestD = 28;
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
  const leg = journey.activeLeg();
  const inst = journey.instruction(lang, nearName());
  const showNav = mode === "journey" && journey.phase !== "opening";
  hud.render({
    lang,
    mode,
    floor: leg?.floor ?? "1F",
    instruction: inst.title,
    sub: inst.sub,
    remainMetres: journey.remainMetres(),
    journeyTitle:
      lang === "ja"
        ? "Demo  丸の内中央口 → 日本橋口"
        : "Demo  Marunouchi Central → Nihonbashi",
    progress: journey.progress,
    legs: journey.legs,
    showNav,
    demoBadge: true,
    playing: journey.playing,
  });
}

function placeLabels() {
  labelLayer.innerHTML = "";
  labels.length = 0;
  for (const p of pois) {
    if (!p.name) continue;
    if (!(p.kind === "exit" || p.name.includes("口") || p.name.includes("改札"))) continue;
    const el = document.createElement("div");
    el.className = "label3d";
    el.textContent = p.name;
    el.hidden = true;
    labelLayer.appendChild(el);
    labels.push({ el, pos: new THREE.Vector3(p.x, p.y + 2.2, p.z) });
  }
}

function updateLabels(user: THREE.Vector3) {
  for (const L of labels) {
    const show = L.pos.distanceTo(user) < 48;
    L.el.hidden = !show;
    if (!show) continue;
    _proj.copy(L.pos).project(camera);
    if (_proj.z > 1) {
      L.el.hidden = true;
      continue;
    }
    L.el.style.transform = `translate(${(_proj.x * 0.5 + 0.5) * innerWidth}px, ${
      (-_proj.y * 0.5 + 0.5) * innerHeight
    }px) translate(-50%, -120%)`;
  }
}

function runOpening(onDone: () => void) {
  journey.phase = "opening";
  const plan = planPose(manifestBBox);
  const { pos, tan } = journey.sample(network, 0);
  world.setUserAt(pos.x, pos.y, pos.z, tan, 0);
  world.focusOrdinal = network.nodes[journey.path[0]]?.ordinal ?? 1;
  world.explode = 0;

  if (reduced) {
    follow.reset();
    follow.sample(camera, pos, tan, 0.016, true);
    journey.phase = "travel";
    onDone();
    return;
  }

  camera.position.copy(plan.position);
  camera.lookAt(plan.look);
  camera.fov = plan.fov;
  camera.updateProjectionMatrix();

  const state = { t: 0, explode: 0 };
  const endPos = new THREE.Vector3();
  follow.distance = 36;
  // compute follow desired once
  follow.reset();
  follow.sample(camera, pos, tan, 0.016, true);
  endPos.copy(camera.position);

  camera.position.copy(plan.position);
  camera.lookAt(plan.look);

  const tl = gsap.timeline({
    onComplete: () => {
      journey.phase = "travel";
      follow.reset();
      onDone();
    },
  });
  tl.to(state, {
    t: 1,
    duration: 2.4,
    ease: "power2.inOut",
    onUpdate: () => {
      camera.position.lerpVectors(plan.position, endPos, state.t);
      const look = plan.look.clone().lerp(pos, state.t);
      camera.lookAt(look);
      camera.fov = THREE.MathUtils.lerp(plan.fov, follow.fov, state.t);
      camera.updateProjectionMatrix();
      world.explode = state.t * 0.15;
    },
  });
  tl.to(world, { explode: 0, duration: 0.8, ease: "power2.out" }, "-=0.4");
}

function runFinale() {
  if (journey.phase === "finale") return;
  journey.phase = "finale";
  journey.playing = false;
  world.focusOrdinal = null;
  const plan = planPose(manifestBBox);
  const explodeProxy = { v: world.explode };
  gsap.to(explodeProxy, {
    v: 1,
    duration: 2.2,
    ease: "power2.inOut",
    onUpdate: () => {
      world.explode = explodeProxy.v;
    },
  });
  gsap.to(camera.position, {
    x: plan.look.x + 160,
    y: 130,
    z: plan.look.z + 140,
    duration: 2.4,
    ease: "power2.inOut",
    onUpdate: () => camera.lookAt(plan.look),
  });
  const fovProxy = { f: camera.fov };
  gsap.to(fovProxy, {
    f: 20,
    duration: 2.4,
    onUpdate: () => {
      camera.fov = fovProxy.f;
      camera.updateProjectionMatrix();
    },
  });
}

function startJourney(replay = false) {
  mode = "journey";
  explorer.enabled = false;
  journey.playing = true;
  journey.progress = 0;
  follow.reset();
  if (replay || reduced) {
    journey.phase = "travel";
  } else {
    runOpening(() => {
      syncHud();
    });
  }
}

hud.onAction = (a) => {
  if (a === "play") journey.playing = true;
  if (a === "pause") journey.playing = false;
  if (a === "lang") lang = lang === "ja" ? "en" : "ja";
  if (a === "replay") startJourney(true);
  if (a === "journey") startJourney(true);
  if (a === "explore") {
    mode = "explore";
    explorer.enabled = true;
    const { pos } = journey.sample(network, journey.progress);
    explorer.setStart(pos.x, pos.y, pos.z, journey.activeLeg()?.ordinal ?? 1);
    explorer.controls.target.copy(pos);
  }
  syncHud();
};

async function boot() {
  const manifest = await loadManifest();
  attr.textContent =
    manifest.attribution +
    " · Not survey-grade. Demo journey is illustrative only.";
  manifestBBox = manifest.bbox;
  network = await loadNetwork();
  pois = await loadPois();
  await world.load(manifest);

  const ends = journey.build(network, pois);
  world.setRoute(network.nodes, journey.path, new THREE.Vector2(innerWidth, innerHeight));
  placeLabels();

  explorer.setFloors(
    manifest.chunks
      .filter((c) => ["1F", "G", "B1"].includes(c.floor))
      .map((c) => ({ id: c.floor, ordinal: c.ordinal, y: c.y })),
  );

  console.info(
    "[demo]",
    ends.start.name,
    "→",
    ends.end.name,
    `${journey.metres.toFixed(0)} m`,
    "illustrative",
  );

  startJourney(false);
  syncHud();
  (window as unknown as { __APP_READY__?: boolean }).__APP_READY__ = true;

  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let user = new THREE.Vector3();
    let tan = new THREE.Vector3(0, 0, 1);

    if (mode === "journey") {
      if (journey.phase === "travel") journey.tick(dt);
      if (journey.phase === "arrive") runFinale();

      const sample = journey.sample(network);
      user.copy(sample.pos);
      tan.copy(sample.tan);
      world.setUserAt(user.x, user.y, user.z, tan, dt);
      world.focusOrdinal =
        network.nodes[
          journey.path[Math.min(journey.path.length - 1, Math.floor(journey.progress * (journey.path.length - 1)))]
        ]?.ordinal ?? null;
      world.updateRouteProgress(journey.progress, dt);

      if (journey.phase === "travel" || journey.phase === "arrive") {
        const leg = journey.activeLeg();
        follow.distance = leg?.kind === "stairs" || leg?.kind === "escalator" ? 42 : 36;
        follow.sample(camera, user, tan, dt, reduced);
      } else if (journey.phase === "opening") {
        // GSAP owns camera
        world.setUserAt(user.x, user.y, user.z, tan, dt);
      }
    } else {
      explorer.update(dt);
      user.copy(explorer.position);
      world.setUserAt(user.x, user.y, user.z, new THREE.Vector3(0, 0, 1), dt);
      world.focusOrdinal = explorer.focusOrdinal;
      world.explode = explorer.zoomOutAmount(
        Math.max(manifestBBox.maxX - manifestBBox.minX, manifestBBox.maxZ - manifestBBox.minZ),
      );
    }

    world.updateFloorFocus();
    updateLabels(user);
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
