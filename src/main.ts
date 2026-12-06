import "./styles/main.css";
import * as THREE from "three";
import {
  StationWorld,
  loadManifest,
  loadNetwork,
  loadPois,
  type Poi,
} from "./scene/StationWorld";
import { astar, nearestNode, type Network } from "./nav/astar";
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
renderer.setClearColor(0xe8e6e1, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe8e6e1);

const camera = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 1, 6000);
const world = new StationWorld();
scene.add(world.group);

const explorer = new Explorer(camera, canvas);
const hud = new Hud(hudRoot);

let network: Network;
let pois: Poi[] = [];
let lang: "en" | "ja" = "ja";
let mode: HudState["mode"] = "explore";
let routeOn = false;
let path: number[] = [];
let bboxSpan = 400;
let manifestBBox = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };

function floorLabel(ordinal: number) {
  if (Math.abs(ordinal + 1) < 0.2) return "B1";
  if (Math.abs(ordinal) < 0.2) return "G";
  if (Math.abs(ordinal - 1) < 0.2) return "1F";
  return ordinal.toFixed(1);
}

function findPoi(nameIncludes: string) {
  return pois.find((p) => p.name && p.name.includes(nameIncludes));
}

function buildOptionalRoute() {
  const a = findPoi("丸の内中央");
  const b = findPoi("日本橋");
  if (!a || !b) return;
  const sIdx = nearestNode(network, a.x, a.y, a.z, a.ordinal);
  const eIdx = nearestNode(network, b.x, b.y, b.z, b.ordinal);
  if (sIdx == null || eIdx == null) return;
  // Direct path — no forced via (user asked to remove self-routing)
  const res = astar(network, sIdx, eIdx, {});
  if (!res) return;
  path = res.path;
  world.setRoute(network.nodes, path);
  world.setRouteVisible(routeOn);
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
        ? zoom > 0.65
          ? "東京駅 全体ビュー"
          : `${floor} を探索中`
        : zoom > 0.65
          ? "Tokyo Station — full view"
          : `Exploring ${floor}`,
    zoomLabel:
      lang === "ja"
        ? `ズーム ${Math.round((1 - zoom) * 100)}% · スクロールで全体表示`
        : `Zoom ${Math.round((1 - zoom) * 100)}% · scroll out for whole station`,
    hint:
      lang === "ja"
        ? "WASD / 矢印で移動 · マウスドラッグで回転 · スクロールでズーム · Q/E で階移動"
        : "WASD / arrows move · drag orbit · scroll zoom · Q/E change floor",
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
    if (!path.length) buildOptionalRoute();
    world.setRouteVisible(routeOn);
  }
  if (a === "floor-up") explorer.floorUp();
  if (a === "floor-down") explorer.floorDown();
  if (a === "overview") {
    explorer.frameStation(manifestBBox, explorer.position.y);
  }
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

  network = await loadNetwork();
  pois = await loadPois();
  await world.load(manifest);

  explorer.setFloors(
    manifest.chunks.map((c) => ({ id: c.floor, ordinal: c.ordinal, y: c.y })),
  );

  // Start at Marunouchi Central on 1F — always frame something real
  const start = findPoi("丸の内中央");
  if (start) {
    explorer.setStart(start.x, start.y - 1, start.z, start.ordinal);
    explorer.targetOrdinal = start.ordinal;
    // Mid zoom so floors are readable immediately
    camera.position.set(start.x + 55, start.y + 48, start.z + 70);
    camera.lookAt(start.x, start.y, start.z);
    explorer.controls.target.set(start.x, start.y - 1, start.z);
    explorer.controls.update();
  } else {
    explorer.frameStation(manifest.bbox, 0);
  }

  world.focusOrdinal = explorer.focusOrdinal;
  world.setUserAt(explorer.position.x, explorer.position.y, explorer.position.z);
  world.updateFloorFocus(0);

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
    // Explode layers as you zoom out — whole-station blueprint
    world.updateFloorFocus(zoom * 0.95);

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
