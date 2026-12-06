# Performance notes — Tokyo Station indoor

## Budget targets
- Mid tier ~60 fps on 2020+ laptop iGPU; mobile ≥30 fps
- Draw calls ≤ 40; triangles ≤ 300k
- Station data ≤ 1.5 MB gzip (lazy per level)
- Lighthouse mobile: Perf ≥ 85, A11y ≥ 95, BP ≥ 95, SEO ≥ 95
- Lighthouse desktop Perf ≥ 90; LCP ≤ 2.5 s (throttled mobile)

## Measured (this environment)

### Automated gates
| Check | Result |
|---|---|
| `pnpm build` | pass |
| `pnpm test:data` | 7/7 |
| `pnpm test:e2e` | 20/20 (desktop / mobile / reduced-motion / no-webgl) |
| Route A | 368.1 m (target 366 ±10%) |
| Route B | 436 m (target 434 ±10%) |
| axe serious/critical | 0 |

### Lighthouse
Prior DOM-led lab scores (mobile Perf 92 / desktop 99) were measured before the station rebuild. Re-run locally against `http://127.0.0.1:3100/ja` after `pnpm build && pnpm exec next start -p 3100`. Heavy R3F still boots after idle/input (or immediately with `?qa=1`).

### FPS
SwiftShader on this VM is not a mid laptop iGPU — do not treat headless fps as the product claim. Re-measure on real hardware.

### Screenshots
`qa/screens/` — desktop progress 0.00–0.95 + explore; mobile 0.04 / 0.25 / 0.65.

### Known data limits
- Ticket gates and platforms are not modelled.
- Marunouchi Central gate is non-routable (snap > 15 m).
- Display elevations exaggerated (G = 0 m, B1 = −10 m).
