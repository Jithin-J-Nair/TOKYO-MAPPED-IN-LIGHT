import "./styles/main.css";
import * as THREE from "three";
import gsap from "gsap";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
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
import { createAtmosphere } from "./scene/atmosphere";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const hudRoot = document.getElementById("hud") as HTMLElement;
const attr = document.getElementById("attr") as HTMLElement;

const isMobile = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
let quality: "high" | "mid" | "low" = isMobile
  ? "low"
  : devicePixelRatio > 2
    ? "mid"
    : "high";
let dprCap = quality === "low" ? 1.25 : quality === "mid" ? 1.75 : 2;
let useGrade = quality !== "low";

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: quality !== "low",
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0xd9d2c8, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd5cec4, 0.00055);
const atmosphere = createAtmosphere();
scene.add(atmosphere.mesh);

const camera = new THREE.PerspectiveCamera(22, innerWidth / innerHeight, 0.5, 5000);
const world = new StationWorld();
scene.add(world.group);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const gradePass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.48 },
    uWarmth: { value: 0.035 },
    uContrast: { value: 1.07 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    uniform float uWarmth;
    uniform float uContrast;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = (c.rgb - 0.5) * uContrast + 0.5;
      col.r += uWarmth;
      col.b -= uWarmth * 0.55;
      float d = distance(vUv, vec2(0.5));
      col *= smoothstep(1.05, 0.28, d * (0.55 + uVignette));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
composer.addPass(gradePass);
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
const labels: { el: HTMLElement; pos: THREE.Vector3; sticky?: boolean }[] = [];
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
  const phase = journey.phase;
  const showNav = mode === "journey" && phase !== "opening" && phase !== "finale";
  hud.render({
    lang,
    mode,
    floor: leg?.floor ?? "1F",
    instruction: inst.title,
    sub: inst.sub,
    remainMetres: journey.remainMetres(),
    journeyTitle:
      lang === "ja"
        ? "丸の内中央口 → 日本橋口"
        : "Marunouchi Central → Nihonbashi",
    progress: journey.progress,
    legs: journey.legs,
    showNav,
    demoBadge: true,
    playing: journey.playing,
    brandOpen: phase === "opening",
  });
}

function poiIcon(p: Poi) {
  if (p.kind === "exit" || (p.name && /口/.test(p.name))) return "↗";
  if (p.category === "B021" || (p.name && p.name.includes("階段"))) return "☰";
  if (p.category === "B023" || (p.name && p.name.includes("エスカレ"))) return "⇅";
  if (p.category === "B022" || (p.name && p.name.includes("エレベ"))) return "▣";
  if (p.name && p.name.includes("改札")) return "▥";
  return "•";
}

function pathProximity(p: Poi) {
  let best = Infinity;
  for (const i of journey.path) {
    const n = network.nodes[i];
    const d = Math.hypot(p.x - n.x, p.z - n.z) + Math.abs(p.ordinal - n.ordinal) * 8;
    if (d < best) best = d;
  }
  return best;
}

function placeLabels() {
  labelLayer.innerHTML = "";
  labels.length = 0;
  const picked: Poi[] = [];
  for (const p of pois) {
    if (!p.name) continue;
    const keep =
      p.kind === "exit" ||
      /口|改札|階段|エスカレ|エレベ/.test(p.name) ||
      p.category === "B021" ||
      p.category === "B022" ||
      p.category === "B023";
    if (!keep) continue;
    if (pathProximity(p) > 55) continue;
    picked.push(p);
  }
  picked.sort((a, b) => {
    const rank = (p: Poi) =>
      p.kind === "exit" ? 0 : p.name?.includes("改札") ? 1 : p.category?.startsWith("B02") ? 2 : 3;
    return rank(a) - rank(b) || pathProximity(a) - pathProximity(b);
  });
  const cap = quality === "low" ? 10 : 16;
  for (const p of picked.slice(0, cap)) {
    const el = document.createElement("div");
    el.className = `label3d kind-${p.kind}`;
    el.innerHTML = `<span class="ico">${poiIcon(p)}</span><span>${p.name}</span>`;
    el.hidden = true;
    labelLayer.appendChild(el);
    const sticky = p.kind === "exit" && /丸の内中央|日本橋/.test(p.name ?? "");
    labels.push({
      el,
      pos: new THREE.Vector3(p.x, p.y + 2.4, p.z),
      sticky,
    });
  }
}

function updateLabels(user: THREE.Vector3) {
  const radius = quality === "low" ? 40 : 56;
  for (const L of labels) {
    const show = L.sticky || L.pos.distanceTo(user) < radius;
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
  syncHud();

  if (reduced) {
    follow.reset();
    follow.sample(camera, pos, tan, 0.016, true);
    journey.phase = "travel";
    onDone();
    return;
  }

  const endPos = new THREE.Vector3();
  follow.distance = 38;
  follow.reset();
  follow.sample(camera, pos, tan, 0.016, true);
  endPos.copy(camera.position);

  const startPos = new THREE.Vector3(
    plan.look.x,
    Math.max(320, plan.position.y * 1.05),
    plan.look.z + 8,
  );
  const lookTmp = new THREE.Vector3();
  camera.position.copy(startPos);
  camera.lookAt(plan.look);
  camera.fov = 16;
  camera.updateProjectionMatrix();

  const state = { t: 0 };
  const tl = gsap.timeline({
    onComplete: () => {
      journey.phase = "travel";
      follow.reset();
      onDone();
    },
  });
  tl.to({}, { duration: 0.9 }); // brand beat
  tl.to(state, {
    t: 1,
    duration: 3.2,
    ease: "power3.inOut",
    onUpdate: () => {
      const ease = state.t;
      camera.position.lerpVectors(startPos, endPos, ease);
      lookTmp.lerpVectors(plan.look, pos, ease);
      camera.lookAt(lookTmp);
      camera.fov = THREE.MathUtils.lerp(16, follow.fov, ease);
      camera.updateProjectionMatrix();
      world.explode = Math.sin(ease * Math.PI) * 0.22;
    },
  });
  const settle = { v: 0.05 };
  tl.to(settle, {
    v: 0,
    duration: 0.7,
    ease: "power2.out",
    onUpdate: () => {
      world.explode = settle.v;
    },
  });
}

function runFinale() {
  if (journey.phase === "finale") return;
  journey.phase = "finale";
  journey.playing = false;
  world.focusOrdinal = null;
  world.verticalAmount = 0;
  const plan = planPose(manifestBBox);
  const explodeProxy = { v: world.explode };
  const xrayProxy = { v: world.xrayAmount };
  gsap.to(explodeProxy, {
    v: 1,
    duration: 2.5,
    ease: "power2.inOut",
    onUpdate: () => {
      world.explode = explodeProxy.v;
    },
  });
  gsap.to(xrayProxy, {
    v: 1,
    duration: 2.8,
    ease: "power1.inOut",
    onUpdate: () => world.setXray(xrayProxy.v),
  });
  gsap.to(camera.position, {
    x: plan.look.x + 240,
    y: 210,
    z: plan.look.z + 200,
    duration: 3.0,
    ease: "power2.inOut",
    onUpdate: () => camera.lookAt(plan.look.x, 10, plan.look.z),
  });
  const fovProxy = { f: camera.fov };
  gsap.to(fovProxy, {
    f: 17,
    duration: 2.8,
    onUpdate: () => {
      camera.fov = fovProxy.f;
      camera.updateProjectionMatrix();
    },
  });
  syncHud();
}

/** Pull back + lift + floor separation during stairs/escalator so vertical ribbons read. */
function applyVerticalChoreography(legKind: string | undefined, dt: number) {
  const vertical = legKind === "stairs" || legKind === "escalator" || legKind === "elevator";
  const targetAmt = vertical ? 1 : 0;
  world.verticalAmount = THREE.MathUtils.damp(world.verticalAmount, targetAmt, 3.2, dt);
  const v = world.verticalAmount;
  const targetDist = THREE.MathUtils.lerp(36, 58, v);
  const targetPitch = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(50, 38, v));
  const targetFov = THREE.MathUtils.lerp(22, 28, v);
  follow.distance = THREE.MathUtils.damp(follow.distance, targetDist, 4.5, dt);
  follow.pitch = THREE.MathUtils.damp(follow.pitch, targetPitch, 4.5, dt);
  follow.fov = THREE.MathUtils.damp(follow.fov, targetFov, 4.5, dt);
  follow.lookLift = THREE.MathUtils.lerp(1.4, 3.2, v);
  follow.lookAhead = THREE.MathUtils.lerp(6, 2.5, v);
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
  world.setQuality(quality);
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

  const api = window as unknown as {
    __APP_READY__?: boolean;
    __APP_SEEK__?: (u: number) => void;
    __APP_FINALE__?: () => void;
    __APP_STATE__?: () => { progress: number; floor: string; phase: string; vertical: number };
  };
  api.__APP_SEEK__ = (u: number) => {
    mode = "journey";
    explorer.enabled = false;
    journey.playing = false;
    journey.phase = "travel";
    journey.progress = THREE.MathUtils.clamp(u, 0, 0.999);
    world.explode = 0;
    world.setXray(0);
    follow.reset();
    const sample = journey.sample(network);
    world.setUserAt(sample.pos.x, sample.pos.y, sample.pos.z, sample.tan, 0.016);
    const leg = journey.activeLeg();
    world.focusOrdinal = leg?.ordinal ?? 1;
    world.verticalAmount =
      leg?.kind === "stairs" || leg?.kind === "escalator" || leg?.kind === "elevator" ? 1 : 0;
    applyVerticalChoreography(leg?.kind, 1);
    follow.sample(camera, sample.pos, sample.tan, 1, true);
    world.updateRouteProgress(journey.progress, 0.016);
    world.updateFloorFocus();
    syncHud();
  };
  api.__APP_FINALE__ = () => {
    journey.progress = 1;
    journey.playing = false;
    // Allow re-trigger from tests after a prior finale
    journey.phase = "arrive";
    world.explode = 0;
    world.setXray(0);
    runFinale();
  };
  api.__APP_STATE__ = () => ({
    progress: journey.progress,
    floor: journey.activeLeg()?.floor ?? "",
    phase: journey.phase,
    vertical: world.verticalAmount,
  });
  api.__APP_READY__ = true;

  let last = performance.now();
  let fpsEma = 60;
  let adaptCooldown = 2;
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    fpsEma = fpsEma * 0.9 + (dt > 0 ? 1 / dt : 60) * 0.1;
    adaptCooldown -= dt;
    if (adaptCooldown <= 0 && !isMobile) {
      adaptCooldown = 1.5;
      if (fpsEma < 28 && quality !== "low") {
        quality = quality === "high" ? "mid" : "low";
        dprCap = quality === "low" ? 1.2 : 1.5;
        renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap));
        world.setQuality(quality);
        if (quality === "low") useGrade = false;
      }
    }

    atmosphere.uniforms.uTime.value = now * 0.001;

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
        applyVerticalChoreography(leg?.kind, dt);
        follow.sample(camera, user, tan, dt, reduced);
      } else if (journey.phase === "opening") {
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
      world.verticalAmount = THREE.MathUtils.damp(world.verticalAmount, 0, 4, dt);
    }

    world.updateFloorFocus();
    updateLabels(user);
    syncHud();
    if (useGrade) composer.render();
    else renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  world.resize(innerWidth, innerHeight);
});

boot().catch((e) => {
  console.error(e);
  attr.textContent = String(e);
});
