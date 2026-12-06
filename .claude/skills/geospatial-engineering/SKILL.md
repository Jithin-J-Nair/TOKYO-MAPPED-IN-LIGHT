---
name: geospatial-engineering
description: Authoritative CRS and ENU conversion for MLIT Tokyo Station indoor GIS. Use when building or validating spatial data, floors, or coordinate transforms.
---

# Geospatial Engineering (Tokyo Station)

## Source
- MLIT 東京駅周辺屋内地図 — JR東京駅 floors **B1 / 0 / 1** only (`survey: 無` in meta.xml).
- CRS: **JGD2011 geographic** (lon/lat degrees) per `.prj`.
- Never invent B2/B3 for JR. Never claim survey-grade.

## Authoritative pipeline
`tools/build_data.py` is the single writer of `public/data/*`.

1. Origin = centroid of JR **1F Floor** polygons (lon0, lat0).
2. Local ENU metres:
   - `x = (lon - lon0) * 111320 * cos(lat0)`
   - `z = -(lat - lat0) * 110574`  (north-positive after negation of lat delta)
   - `y = ordinal * FLOOR_H` with `FLOOR_H = 4.6`
3. Persist origin in `manifest.json` → `origin.lon/lat`.
4. All meshes, nodes, POIs, connectors use this frame. **No second origin.**

## Failure modes
- Mixing MapLibre vendor ENU (different origin/axis) with `network.json` → A* snaps wrong / blank framing.
- Using raw lon/lat in Three.js → precision jitter.
- Double-projecting already-local coords.

## Verify
```bash
npm run data:build          # PASS + layer counts
python3 tools/validate_coords.py
```
Checks: origin present, chunk/node bbox overlap, floor ordinals ∈ {-1,0,1}, no NaNs.
