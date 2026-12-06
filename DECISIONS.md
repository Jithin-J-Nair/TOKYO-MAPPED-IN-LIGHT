# Decisions — Tokyo Station 3D Navigation

## Reference
Watched `reference/walkthrough.mp4` (WhatsApp export). Target: GIS symbolic-realism diagram, not photoreal, not marketing-splash UI.

## Architecture (from film)
1. **Camera**: Narrow FOV (~18°), pitch ~50°, **rigid follow** of the blue dot (no spring / no shake). Same pitch through stairs; only altitude follows the path.
2. **Look**: Background `#F3F3F3`; floors as pale glass + dark edge lines; flat MeshBasicMaterial; route `#E91E63`; user `#4285F4` + white ring pulse.
3. **HUD**: Top-left micro-title; top instruction card (floor chip + text); bottom white journey strip. **No full-screen marketing overlays** during play (title only 1.5s at start, end card only at finale).
4. **Floors**: Cull floors above the traveler; explode + ghost at finale.
5. **Vertical**: Magenta translucent “waterfall” planes on level-changing path segments; floating CSS2D pills for stairs/gates when nearby.

## Log
- **2026-12-06**: Replaced spring-damped camera (caused shake) with rigid offset + light lerp.
- **2026-12-06**: Removed always-visible title/end cards (CSS `display:grid` overrode `[hidden]` and blocked the map).
- **2026-12-06**: Demo route prefers a cross-floor path when possible so stairs match the film structure.
- **2026-12-06**: Skills stay global; stack remains Vite + Three.js (pinned) + vanilla HUD.
- **2026-12-06**: Film port — MeshBasic glass floors + edge lines, FOV 18°, cull floors above traveler, magenta vertical planes, top/bottom HUD only during route, brief title ≤1.5s, CSS2D pills near stairs/exits.
