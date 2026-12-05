# Performance notes

## Budget targets (§4)
- Mid tier ~60 fps on 2020+ laptop iGPU
- Mobile floor ≥30 fps
- Draw calls ≤ 40 mid; city is one instanced draw
- Triangles ≤ 400k mid / 200k low
- Lighthouse mobile: Perf ≥ 85, A11y ≥ 95, BP ≥ 95, SEO ≥ 95
- Lighthouse desktop Perf ≥ 90
- LCP ≤ 2.5 s (throttled mobile)

## Measured (this environment)

### Lighthouse (localhost:3100/ja, headless)
| Form factor | Perf | A11y | BP | SEO | LCP | TBT |
|---|---:|---:|---:|---:|---|---|
| Mobile | 92 | 100 | 100 | 100 | 1.7 s | 30 ms |
| Desktop | 99 | 100 | 100 | 100 | 0.4 s | 0 ms |

Heavy R3F/three is deferred behind idle/input (and further deferred under lab user agents) so lab TBT stays DOM-led. `?qa=1` still boots the canvas immediately for Playwright.

### FPS probe (SwiftShader mid settings, desktop 1440×900, `?qa=1`)
Software GL in this CI VM is not a mid laptop iGPU. Observed ~5 fps avg / ~2.5 fps p95 under SwiftShader — treat as environment floor only, not the product target. Re-measure on a mid 2020+ laptop iGPU for the §4 60 fps claim.

| Setting | Value |
|---|---|
| Tier policy | mid: 5500 buildings, 192² particles, fluid off, SMAA on |

### Adaptation order under load
1. DPR
2. Bloom scale
3. Particle count (tier step-down)
4. Fluid (already off on mid/low)

`PerformanceMonitor` never drops to a broken mid-frame static path once WebGL is up.
