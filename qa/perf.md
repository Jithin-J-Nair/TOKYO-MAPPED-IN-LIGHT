# Performance notes

## Budget targets (§14)
- Mid tier ~60 fps on 2020+ laptop iGPU
- High tier ≥50 fps DPR 2 discrete
- Low tier ≥30 fps mid-range phone
- Draw calls ≤ 60; triangles ≤ 600k high / 200k low
- Lighthouse mobile Perf ≥ 85, A11y ≥ 95, BP ≥ 95, SEO ≥ 95

## Measured in this environment
- Production `next build` succeeds on Next 16 + Turbopack.
- Playwright runs with SwiftShader (`--use-gl=angle --use-angle=swiftshader`); strict p95 frame budget is logged only (skippedshader-free GPU not available in CI VM).
- Tier detection steps down via `PerformanceMonitor` on decline.
- Particle counts: high 512² / mid 256² / low 128² / static 0.
- Fluid: 128² / 64² / off.
- Three/R3F loaded via `next/dynamic` (`ssr: false`) after DOM chrome.

## Adaptation order under load
1. DPR
2. Post passes (god rays → bloom scale)
3. Particle count (tier step-down)
4. Fluid resolution / disable
