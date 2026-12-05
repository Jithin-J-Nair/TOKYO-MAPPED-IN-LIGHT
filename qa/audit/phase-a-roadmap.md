# Implementation roadmap (from repo audit)

## Findings

1. **Worked:** Seven-scene Lenis/GSAP storyboard, GPU tiers, reduced-motion camera holds, static fallback, concierge API shape, custom city/window shaders, post stack.
2. **Incomplete / incorrect:** Procedural fake city presented as Tokyo; fictional POIs with invented hours; camera framed a ~2.4 km toy city; labels named Atlas Tower / Azabu fictionally.
3. **Reuse:** Instanced building shader path, worker pipeline, sceneRefs progress, pins/routes/particles morph system, a11y + Playwright harness.
4. **Replace:** `cityGen` procedural grid → OSM OBB loader; `pois.ts` → verified landmarks; camera keys → ENU landmark choreography.

## Phases

| Phase | Status |
| --- | --- |
| A Audit + skills + art direction | Done |
| B Foundations (tiers, reduced-motion, build/test config) | In progress |
| C Real Tokyo OSM + landmarks + attribution | Done (western footprints; eastern markers) |
| D–E Cinematic camera / shaders / scene coherence | In progress |
| F Concierge grounding | Done (verified landmarks; no invented hours) |
| G–H Perf / a11y / Playwright QA | Pending |
| I Report + PR | Pending |

## Art direction (locked)

- Night ink palette (`#07080B` / mist / sodium / signal red) retained.
- Brand: Lumen Atlas — hero-level, not SaaS cards.
- Geography is the hero visual: real ENU city mass west of Tokyo Station + silhouette landmarks.
- Routes read as light trails, labeled as stylized (not surveyed roads).
