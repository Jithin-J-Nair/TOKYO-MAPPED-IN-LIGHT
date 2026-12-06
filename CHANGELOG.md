# Changelog

## 2026-12-06 — Cinematic digital twin foundation

- Restored single ENU pipeline via `tools/build_data.py` (JR **1F / G / B1** only).
- Root-caused A* failure: MapLibre vendor ENU ≠ network ENU; cleared dual-origin usage.
- Rebuilt walkable graph from `Tokyo_node` / `Tokyo_Link` in the same frame as meshes.
- Journey mode default: GSAP opening → locked follow-cam → magenta+white Line2 route → vertical ribbons → demo HUD (explicitly illustrative).
- Architectural ivory palette (removed full-floor neon).
- Project skills under `.cursor/skills/` + `tools/validate_coords.py`.

## Earlier

- MapLibre MIT geojson port (exploratory; superseded as authoritative mesh/graph source).
- Explorer orbit controls retained as secondary mode.
