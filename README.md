# Tokyo Station — Cinematic Indoor Navigation

Interactive architectural film + graph-based **illustrative** demo journey for JR Tokyo Station indoor GIS.

## Provenance

出典：国土交通省 高精度測位社会プロジェクト『東京駅周辺屋内地図オープンデータ』  
Dataset: https://www.geospatial.jp/ckan/dataset/mlit-indoor-tokyo-r2  

- JR archive floors: **1F / 0 (G) / B1** only. No invented B2/B3 station plates.
- Source metadata: `<survey>無</survey>` — **not survey-grade**, not an official guide.
- Optional MIT reference under `vendor/mlit-maplibre`. Authoritative runtime data comes from `tools/build_data.py`.

## Demo journey (illustrative)

丸の内中央口 → 日本橋口 on the MLIT `Tokyo_Link` graph.  
**Not a validated navigation product.** Labeled in the HUD.

## Coordinate system

One ENU metre frame from `build_data.py`:

- Origin = JR 1F Floor centroid (JGD2011 lon/lat).
- `x = (lon-lon0)·111320·cos(lat0)`, `z = -(lat-lat0)·110574`, `y = ordinal·4.6`.
- Meshes, network, POIs, connectors share this frame (`manifest.origin`).

## Setup

```bash
python3 -m pip install pyshp shapely mapbox-earcut numpy
npm install
npm run data:build
python3 tools/validate_coords.py
npm run dev
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run data:build` | Authoritative GIS → `public/data` |
| `npm run typecheck` / `build` / `test` / `test:e2e` | Quality gates |

## Controls

- **Journey (default)**: Play / Pause / Replay — cinematic follow along demo route
- **Explore**: orbit + WASD / scroll
- **EN/JA**: HUD language

## Architecture

SpatialData → ENU → NavigationGraph → A* → JourneyController → Traveller + Line2 route + FollowCam + HUD + GSAP

## Limitations

- Light collision; procedural `FLOOR_H=4.6`; Drawing not walls.
- See `AGENTS.md`, `DECISIONS.md`, `CHANGELOG.md`.
