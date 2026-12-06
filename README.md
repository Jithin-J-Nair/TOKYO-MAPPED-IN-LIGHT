# Tokyo, Mapped in Light / 光で描く東京

**A personal WebGL concept piece by Jithin J Nair · Lumen Atlas (ルーメンアトラス)**

An award-oriented WebGL concept site exploring *「地図を起点に、体験を価値へ。」 / Starting with maps, we turn experiences into lasting value* as one continuous flight through **real Tokyo geography** (OpenStreetMap footprints + verified landmarks), a city of light, a living map, and an AI concierge grounded in public places.

Concept & build by **Jithin J Nair** · AI Product Engineer · jithinnairjp@gmail.com · [github.com/Jithin-J-Nair](https://github.com/Jithin-J-Nair)

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- three.js + React Three Fiber + Drei + postprocessing
- GSAP (ScrollTrigger, CustomEase) + Lenis
- Zustand, detect-gpu, Zod
- Procedural Web Audio (spatial HRTF)

## Run locally

```bash
pnpm install
pnpm dev
# open http://localhost:3000  (redirects JA/EN by Accept-Language)
```

Production:

```bash
pnpm build
pnpm start -- -p 3100
```

## Optional LLM key (Concierge)

Without keys, the concierge runs in **mock mode** (keyword scoring over verified Tokyo landmarks). Hours/prices are never invented.

Copy `.env.example` → `.env.local`:

```
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
LLM_MODEL=
```

Priority: OpenAI → Anthropic → mock. Never commit secrets.

## GPU tiers

| Tier | Particles | Fluid | Notes |
|------|-----------|-------|-------|
| high | 512² (262,144) | 128² | bloom, god rays, SMAA |
| mid  | 256² | 64² | default laptop |
| low  | 128² | off | ripple fallback |
| static | 0 | off | DOM + CSS poster fallback |

`prefers-reduced-motion` uses still camera compositions and disables fluid/whoosh.

## Geographic data

- Dataset: `public/data/tokyo-buildings.json` (local ENU meters, origin = Tokyo Station).
- Source: OpenStreetMap via Overpass (**ODbL**). Attribution: © OpenStreetMap contributors.
- Rebuild (requires `/tmp/tokyo-raw.json` Overpass `out geom` extract):

```bash
python3 scripts/build-tokyo-data.py
```

Building footprints currently cover a western Tokyo extract (Shibuya–Shinjuku corridor). Eastern landmarks (Skytree, Asakusa, Odaiba) are verified coordinate markers. Route trails are stylized arcs between landmarks — not surveyed road centerlines.

## Scripts

```bash
pnpm lint
pnpm exec playwright test
ANALYZE=true pnpm build   # bundle analyzer
```

## Links

- Repo: https://github.com/Jithin-J-Nair/TOKYO-MAPPED-IN-LIGHT
- Hero stills: `qa/screens/desktop-*.png`

## Deploy

```bash
npx vercel --prod
```

Set optional LLM keys in the Vercel project dashboard only. Live URL: none yet — metadataBase points at the GitHub repo until a public deploy exists; update this README when one does.

## Credits

See `CREDITS.md` (skills, libraries, fonts) and `SHARE.md` (screen-capture shot list).

## Note

Personal WebGL concept piece by Jithin J Nair under the fictional studio name Lumen Atlas. Venue data in the concierge is fictional. Not a commercial product.


## Data

- Raw MLIT indoor shapefile zip: `data/raw/tokyo-indoor.zip` (gitignored).
- Build: `pnpm data:build` → `public/data/station/` + `src/data/station.manifest.ts`.
- Git hooks: `git config core.hooksPath .githooks` (pre-push blocks prompts, raw data, denylist strings).

## Attribution

Map data: 国土交通省「東京駅周辺屋内地図オープンデータ」(令和2年度更新版) / MLIT Tokyo Station indoor map open data — https://www.geospatial.jp/ckan/dataset/mlit-indoor-tokyo-r2 — 政府標準利用規約 (CC BY 4.0 compatible). Processed and simplified; not an official guide.
