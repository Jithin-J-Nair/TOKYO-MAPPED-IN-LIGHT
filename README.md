# Lumen Atlas / ルーメンアトラス — Tokyo Station

A WebGL indoor wayfinding piece for **Tokyo Station**, drawn from government open data. A flat plan wakes into stacked translucent floors; one red line leads you out.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- three.js + React Three Fiber + Drei + postprocessing
- GSAP (ScrollTrigger) + Lenis
- Zustand, detect-gpu

## Run locally

```bash
pnpm install
pnpm data:build   # requires data/raw/tokyo-indoor.zip (gitignored)
pnpm dev
# open http://localhost:3000  (JA/EN by Accept-Language)
```

Production:

```bash
pnpm build
pnpm start -- -p 3100
```

## Data

- Source: 国土交通省「東京駅周辺屋内地図オープンデータ」(令和2年度更新版) / MLIT Tokyo Station indoor map open data — https://www.geospatial.jp/ckan/dataset/mlit-indoor-tokyo-r2 — 政府標準利用規約 (CC BY 4.0 compatible). Processed and simplified; not an official guide.
- Raw zip stays in `data/raw/` (gitignored). Processed output: `public/data/station/` (+ SVG plans for no-WebGL).
- Rebuild: `pnpm data:build` then `pnpm test:data`.
- Expansion hook: same JGD2011 / EPSG:6677 frame; outdoor PLATEAU context is deferred.

## Scripts

```bash
pnpm lint
pnpm test:data
pnpm test:e2e
ANALYZE=true pnpm build
```

Git hooks: `git config core.hooksPath .githooks` (pre-push rejects identity leaks, prompts, and raw data).

## Links

- Repo: https://github.com/Jithin-J-Nair/TOKYO-MAPPED-IN-LIGHT
- Hero stills: `qa/screens/` (final milestone)

## Note

Concept experience under the studio name Lumen Atlas. Not a commercial product or official station guide.
