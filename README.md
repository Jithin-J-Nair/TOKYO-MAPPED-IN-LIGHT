# Tokyo Station 3D Navigation

Static WebGL app: cinematic route + free walkthrough of JR Tokyo Station from MLIT indoor-map open data.

## Attribution / license

出典：国土交通省 高精度測位社会プロジェクト『東京駅周辺屋内地図オープンデータ』

Dataset: https://www.geospatial.jp/ckan/dataset/mlit-indoor-tokyo-r2 — 政府標準利用規約 (CC BY 4.0 compatible). Confirm current terms before public release. Processed and simplified; not an official guide.

## Setup

```bash
# place the zip
cp /path/to/shapefile.zip data/shapefile.zip

python3 -m pip install pyshp shapely mapbox-earcut numpy
npm install
npm run data:build   # must print PASS
npm run dev          # http://127.0.0.1:5173
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run data:build` | Python pipeline → `public/data/` |
| `npm run dev` | Vite dev server |
| `npm run build` | Static `dist/` |
| `npm run preview` | Serve `dist/` on :4173 |
| `npm test` | Vitest (A*) |
| `npm run test:e2e` | Playwright stills → `docs/qa/` |

## Controls

- **Cinematic**: Play/Pause, auto camera along demo route (丸の内中央口 → 日本橋口)
- **Walk**: click canvas for pointer lock; WASD/Shift; touch joysticks; **E** near stairs/escalator/elevator
- **Overview**: orbiting high view; **Explode** separates floors; **Step-free** re-routes

## Approximations

- Wall collision is light (open circulation); Space boundary collision incomplete
- Procedural heights (`FLOOR_H = 4.6`); Drawing lines not promoted to walls
- Other MLIT facilities listed for streaming but only JR Tokyo Station chunks ship in phase 1
- Unresolved category codes render neutral (see `docs/category-map.md`)

See `DECISIONS.md`.
