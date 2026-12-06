import "./styles/main.css";
import * as THREE from "three";
import {
  StationWorld,
  loadManifest,
  loadPois,
  type Poi,
} from "./scene/StationWorld";
import { Hud, type HudState } from "./ui/hud";
import { Explorer } from "./nav/explorer";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const hudRoot = document.getElementById("hud") as HTMLElement;
const attr = document.getElementById("attr") as HTMLElement;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
  alpha: false,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
// Darker ground so MapLibre neon floor strokes read clearly
renderer.setClearColor(0x1a1a1e, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a1e);

const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 1, 8000);
const world = new StationWorld();
scene.add(world.group);

const explorer = new Explorer(camera, canvas);
explorer.controls.maxPolarAngle = Math.PI * 0.495;
const hud = new Hud(hudRoot);

let pois: Poi[] = [];
let lang: "en" | "ja" = "ja";
let mode: HudState["mode"] = "explore";
let routeOn = false;
let bboxSpan = 400;
let manifestBBox = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
const labelLayer = document.createElement("div");
labelLayer.className = "label-layer";
hudRoot.appendChild(labelLayer);
const labelEls: { el: HTMLElement; pos: THREE.Vector3 }[] = [];
const _proj = new THREE.Vector3();

function floorLabel(ordinal: number) {
  if (Math.abs(ordinal + 2) < 0.2) return "B2";
  if (Math.abs(ordinal + 1) < 0.2) return "B1";
  if (Math.abs(ordinal) < 0.2) return "0F";
  if (Math.abs(ordinal - 1) < 0.2) return "1F";
  return ordinal.toFixed(1);
}

function findNamed(includes: string) {
  return pois.find((p) => p.name && p.name.includes(includes));
}

function placeLabels() {
  labelLayer.innerHTML = "";
  labelEls.length = 0;
  const interesting = pois.filter(
    (p) =>
      p.name &&
      (p.name.includes("口") ||
        p.name.includes("改札") ||
        p.name.includes("出口") ||
        p.name.includes("丸の内") ||
        p.name.includes("日本橋") ||
        p.name.includes("八重洲")),
  );
  for (const p of interesting.slice(0, 40)) {
    const el = document.createElement("div");
    el.className = "label3d";
    el.textContent = p.name!;
    el.hidden = true;
    labelLayer.appendChild(el);
    labelEls.push({ el, pos: new THREE.Vector3(p.x, p.y + 2, p.z) });
  }
}

function updateLabels() {
  const user = explorer.position;
  for (const L of labelEls) {
    const d = L.pos.distanceTo(user);
    const show = d < 90;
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

function syncHud() {
  const floor = floorLabel(explorer.targetOrdinal);
  const zoom = explorer.zoomOutAmount(bboxSpan);
  const state: HudState = {
    lang,
    mode,
    floor,
    routeOn,
    status:
      lang === "ja"
        ? zoom > 0.55
          ? "東京駅周辺 屋内3Dマップ"
          : `${floor} を探索中`
        : zoom > 0.55
          ? "Tokyo Station area — indoor 3D"
          : `Exploring ${floor}`,
    zoomLabel:
      lang === "ja"
        ? `ズーム ${Math.round((1 - zoom) * 100)}% · スクロールで全体 · B1青 / 1F緑`
        : `Zoom ${Math.round((1 - zoom) * 100)}% · scroll for whole area · B1 blue / 1F green`,
    hint:
      lang === "ja"
        ? "WASD / 矢印 · ドラッグ回転 · スクロールズーム · Q/E 階移動 · MapLibre系フロア色"
        : "WASD / arrows · drag orbit · scroll zoom · Q/E floors · MapLibre floor colors",
  };
  hud.render(state);
}

hud.onAction = (a) => {
  if (a === "lang") lang = lang === "ja" ? "en" : "ja";
  if (a === "explore") {
    mode = "explore";
    explorer.enabled = true;
  }
  if (a === "route") {
    routeOn = !routeOn;
    // Route graph not yet remapped to new ENU — keep toggle as status only
  }
  if (a === "floor-up") explorer.floorUp();
  if (a === "floor-down") explorer.floorDown();
  if (a === "overview") explorer.frameStation(manifestBBox, explorer.position.y);
  syncHud();
};

async function boot() {
  const manifest = await loadManifest();
  attr.textContent = manifest.attribution;
  manifestBBox = manifest.bbox;
  bboxSpan = Math.max(
    manifest.bbox.maxX - manifest.bbox.minX,
    manifest.bbox.maxZ - manifest.bbox.minZ,
  );

  pois = await loadPois();
  await world.load(manifest);

  explorer.setFloors(
    manifest.chunks.map((c) => ({ id: c.floor, ordinal: c.ordinal, y: c.y })),
  );

  const start =
    findNamed("丸の内中央") ||
    findNamed("丸の内") ||
    pois.find((p) => p.floor === "1F" && p.name) ||
    null;

  // Default: Tokyo Station center on 1F slab height from MapLibre Z
  const sx = start?.x ?? 0;
  const sy = start?.y ?? 18.2;
  const sz = start?.z ?? 0;
  const sord = start?.ordinal ?? 1;
  explorer.setStart(sx, sy, sz, sord);
  explorer.targetOrdinal = sord;
  camera.position.set(sx + 80, sy + 60, sz + 100);
  camera.lookAt(sx, sy, sz);
  explorer.controls.target.set(sx, sy, sz);
  explorer.controls.update();

  world.focusOrdinal = explorer.focusOrdinal;
  world.setUserAt(explorer.position.x, explorer.position.y, explorer.position.z);
  world.updateFloorFocus(0);
  placeLabels();

  syncHud();
  (window as unknown as { __APP_READY__?: boolean }).__APP_READY__ = true;

  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    explorer.update(dt);
    world.focusOrdinal = explorer.focusOrdinal;
    world.setUserAt(explorer.position.x, explorer.position.y, explorer.position.z, dt);
    const zoom = explorer.zoomOutAmount(bboxSpan);
    world.updateFloorFocus(zoom * 0.9);
    updateLabels();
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
});

boot().catch((e) => {
  console.error(e);
  attr.textContent = String(e);
});
