# Decisions

## Coordinate / graph
- **Single ENU** from `tools/build_data.py`. MapLibre vendor geojson is reference-only after the dual-origin A* break.
- JR floors only: 1F, G, B1 per AGENTS.md / meta.xml.

## Product
- Default = **cinematic journey** (not free-orbit-first).
- DEMO route is **illustrative**; HUD states this explicitly.
- Art direction: ivory / graphite architecture; magenta `#E91E63` + white casing route; no full-floor neon.

## Stack
- Vanilla Three.js + GSAP (no React rewrite of the running Vite app).
- Skills live under `.cursor/skills/` for geospatial, graph, camera, particles, visual QA.
