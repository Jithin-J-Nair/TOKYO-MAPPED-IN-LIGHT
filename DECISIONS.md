# Decisions log — Tokyo, Mapped in Light

Append-only. Newest entries at the bottom.

## Phase 0 bootstrap

- **Package manager:** `pnpm` (installed; default per §4).
- **Scaffold location:** App files live at repo root (GitHub repo already named `TOKYO-MAPPED-IN-LIGHT`); nested `tokyo-mapped-in-light/` folder was merged up.
- **GLSL loading:** Turbopack is the default Next 16 bundler. Using `.glsl.ts` modules that export template-string shaders instead of `raw-loader` / webpack `asset/source` rules — more reliable under Turbopack. (Fallback per §6.2.)
- **Theatre.js:** Skipped (default).
- **LLM:** Mock by default; keys from `.env.local` if present.

### Skill digest (rules we will follow)

1. Ground design in a map→experience→AI story; night Tokyo + signal red as the hero visual, not a card dashboard.
2. Typography is a hero element: Shippori Mincho + Inter Tight pairing; bilingual JP/EN display moments.
3. GSAP via `useGSAP` with context cleanup; register ScrollTrigger/CustomEase once; no orphaned tweens.
4. Lenis scroll synced to `gsap.ticker`; one scrubbed master ScrollTrigger timeline; progress via refs (no per-frame React setState).
5. Prefer `light.out` / custom eases; nothing linear except progress bars; no bounce.
6. R3F: one persistent Canvas; never setState inside `useFrame`; dispose unused GPU resources.
7. Custom ShaderMaterials only for hero visuals; shared GLSL chunks; matrixAutoUpdate false on static meshes; instancing for buildings.
8. Post stack order: scene → fluid distort → bloom → god rays → chroma → noise → vignette → transition → ACES.
9. Tier down under load (DPR → particles → post); always keep reduced-motion and a11y paths.
10. Bundle: dynamic-import three/R3F after first paint of DOM text; axe 0 serious; real text in DOM for SEO/SR.
11. Playwright: wait for `__SCENE_READY__`; GPU flags for WebGL; screenshot acts at midpoints.
12. No lorem, no fake metrics, no logo files, no secrets.

## Phase 1–7 notes

- **Hero brand:** `Lumen Atlas` set as a large display signal above the JP headline so the first viewport fails the “remove the nav” brand test less easily.
- **Concierge streaming:** API returns JSON; UI simulates token streaming at ~30 chars / 0.1s for mock and live.
- **Edge runtime warning:** Next 16 deprecates Edge for some routes; kept `runtime = "edge"` for concierge per contract §12; logged for future node migration.
- **Start port:** `pnpm start -- -p 3100` mis-parses under Next 16; use `PORT=3100 pnpm start` instead.
- **Language toggle:** App Router soft navigation was flaky under Lenis `stop()`; switched to `window.location.assign` hard navigation. Logged for later soft-nav revisit.
- **City instances:** Vertex shader uses `aOffset` + `aScale` attributes; instance matrices stay identity to avoid double transforms.
- **PerformanceMonitor:** Never steps down to `static` mid-session (keeps WebGL path).
- **Playwright mobile:** Chromium with iPhone viewport (not WebKit) — WebKit not installed in this environment.

### Active Theory techniques applied (cited §2.1)

- Custom shaders instead of stock materials (Hydra / Medium 2019).
- matrixAutoUpdate false + instancing (Adult Swim Singles).
- City gen in Web Worker (Active Theory v4 / FWA).
- Cheap volumetric fog, emissive windows, fake wet asphalt (v4).
- SDF text in WebGL for district labels; body copy in DOM (Adult Swim).
- GPU tiers (Hydra).
- Exploration-as-narrative flight (Cyera, The Field, TGA Microverse, Xbox Museum, AT V6).

## Rebrand

- Studio brand set to fictional **Lumen Atlas / ルーメンアトラス**.
- Site described as a Lumen Atlas concept experience for Tokyo Station.
- Product labels in acts are fictional (Atlas Layers, Twin Guide, Path Rally, Locus Track, Lumen Concierge).
- Work list replaced with fictional concept studies; HQ floor / building labels removed from copy and 3D labels.

## Real Tokyo geography (2026-05)

- **Primary geo stack:** OpenStreetMap Overpass building footprints → local ENU meters (origin Tokyo Station 35.681236, 139.767125) → oriented bounding-box extrusions as `InstancedMesh` in Three.js. MapLibre evaluated but deferred as primary renderer to avoid dual WebGL canvases and keep the existing cinematic R3F scene coherent.
- **Coverage honesty:** Western Tokyo OSM extract (Shibuya–Shinjuku corridor and surrounds, ~7.7k buildings). Eastern landmarks (Skytree, Asakusa, Odaiba) are verified WGS84 markers/silhouettes without dense eastern footprints until a second Overpass pass succeeds.
- **Routes:** Stylized ENU arcs between verified landmarks — explicitly **not** surveyed road centerlines.
- **Concierge POIs:** Replaced fictional venue list with verified public landmarks; hours/prices/ratings never presented as fact.
- **Attribution:** Footer + dataset meta carry © OpenStreetMap contributors (ODbL).
- **Data path:** `public/data/tokyo-buildings.json`; rebuild via `scripts/build-tokyo-data.py` when `/tmp/tokyo-raw.json` Overpass extract is present.

## Tokyo Station indoor phase 1 (2026-05)

- **Branch:** `cursor/tokyo-station-indoor-f4ca` (cloud naming suffix) off `main`.
- **Skills:** Copied to `~/.cursor/skills`; removed vendored `.claude/skills` and skill `.mdc` mirrors from git.
- **Raw zip:** `data/raw/tokyo-indoor.zip` local only; never committed.
- **PR policy:** Open into `main`; never merge from this agent.
