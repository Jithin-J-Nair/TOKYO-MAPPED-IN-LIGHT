# Changelog

## 2026-12-06 — Film atmosphere art pass

- Gallery gradient dome + ACES tone + vignette grade (post on mid/high).
- Film floor ShaderMaterial (fresnel graphite edges), quieter editorial HUD, Syne brand opening.
- Stronger explode/x-ray separation; brand owns the first seconds.

## 2026-12-06 — GPU route casing + vertical choreography pass

- Replaced fragile Line2 casing with white+magenta **TubeGeometry** (+ soft glow) for real-GPU/SwiftShader reliability.
- Vertical beat: cam pull-back/FOV + adjacent floor separation + ribbon flow chevrons on stairs/escalators.
- Richer traveller (capsule + rim + halo/trail); sparse path-near icon POI pills.
- TouchDesigner-style X-ray finale via Points `ShaderMaterial`; light adaptive DPR/quality.
- 10-still Playwright pack seeks deterministic moments (`__APP_SEEK__` / `__APP_FINALE__`) → `docs/qa/`.

## 2026-12-06 — Cinematic digital twin foundation

- Restored single ENU pipeline via `tools/build_data.py` (JR **1F / G / B1** only).
- Root-caused A* failure: MapLibre vendor ENU ≠ network ENU; cleared dual-origin usage.
- Rebuilt walkable graph from `Tokyo_node` / `Tokyo_Link` in the same frame as meshes.
- Journey mode default: GSAP opening → locked follow-cam → magenta+white route → vertical ribbons → demo HUD (explicitly illustrative).
- Architectural ivory palette (removed full-floor neon).
- Project skills under `.claude/skills/` + `tools/validate_coords.py`.

## Earlier

- MapLibre MIT geojson port (exploratory; superseded as authoritative mesh/graph source).
- Explorer orbit controls retained as secondary mode.
