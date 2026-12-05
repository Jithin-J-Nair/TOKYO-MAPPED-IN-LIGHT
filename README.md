# Tokyo, Mapped in Light / 光で描く東京

**A personal WebGL concept piece by Jithin J Nair · Lumen Atlas (ルーメンアトラス)**

An award-oriented WebGL concept site exploring *「地図を起点に、体験を価値へ。」 / Starting with maps, we turn experiences into lasting value* as one continuous flight through a city of light, a living map, and an AI concierge.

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

Without keys, the concierge runs in **mock mode** (keyword scoring over sample POIs).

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
