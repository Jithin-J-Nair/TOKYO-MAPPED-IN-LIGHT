# Performance notes (honest)

**Environment:** Cursor Cloud Linux VM · Chromium + SwiftShader (software GL) · production `next start` on `:3100` · Asia/Tokyo reference date 2026-05-06.

## What was measured

| Check | Result |
| --- | --- |
| `pnpm build` | Success (~9s compile + SSG) |
| Playwright desktop / mobile / reduced-motion / no-webgl | **36/36 passed** |
| axe serious/critical | **0** |
| Console errors on journey | None (test gated) |

## What was **not** measured (do not invent)

- Real device FPS on iPhone / discrete GPU desktop — unavailable in this SwiftShader environment.
- Lighthouse LCP/CLS/INP on production CDN — no Vercel credentials in this run; local Lighthouse not re-run after geo dataset (would be misleading under software GL).
- Peak GPU memory — not exposed reliably here.

## Budgets observed in code

| Tier | max buildings | particles | notes |
| --- | --- | --- | --- |
| high | 7696 (full dataset) | 512² | bloom + god rays |
| mid | 4800 | 192² | fluid off |
| low | 2400 | 96² | SMAA off |
| static | 0 | 0 | DOM fallback |

Dataset transfer: `public/data/tokyo-buildings.json` ≈ **595 KB** compressed-friendly JSON (~609 KB on disk).

## Known limitations

- Eastern Tokyo lacks dense OSM footprints in this extract (Skytree/Asakusa/Odaiba are verified markers only).
- Routes are stylized landmark arcs, not road centerlines.
- Software GL screenshots understate lighting/bloom quality vs real GPU.
