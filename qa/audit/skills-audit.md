# Skills audit — Tokyo Mapped in Light

Inspected during the real-Tokyo transformation. Stars are approximate at inspection time (GitHub UI / search).

| Skill | Source | Stars (approx.) | Relevance | Location | Status |
| --- | --- | --- | --- | --- | --- |
| karpathy-guidelines | multica-ai / andrej-karpathy-skills | n/a (Cursor plugin) | Surgical changes, verifiable goals | agent skill `$4/.../karpathy-guidelines` | Already installed |
| frontend-design | project `.claude/skills` | n/a | Visual taste / anti-generic UI | `.claude/skills/frontend-design` | Already installed |
| web-design-guidelines | project `.claude/skills` | n/a | Composition / hierarchy | `.claude/skills/web-design-guidelines` | Already installed |
| react-best-practices | project `.claude/skills` | n/a | React/R3F hygiene | `.claude/skills/react-best-practices` | Already installed |
| composition-patterns | project `.claude/skills` | n/a | Component structure | `.claude/skills/composition-patterns` | Already installed |
| threejs-fundamentals | project `.claude/skills` | n/a | Three.js basics | `.claude/skills/threejs-fundamentals` | Already installed |
| threejs-geometry | project `.claude/skills` | n/a | Custom / instanced geometry | `.claude/skills/threejs-geometry` | Already installed |
| threejs-shaders | project `.claude/skills` | n/a | GLSL materials | `.claude/skills/threejs-shaders` | Already installed |
| threejs-performance | project `.claude/skills` | n/a | Draw calls, tiers | `.claude/skills/threejs-performance` | Already installed |
| threejs-postprocessing | project `.claude/skills` | n/a | Bloom / post stack | `.claude/skills/threejs-postprocessing` | Already installed |
| threejs-react-three-fiber | project `.claude/skills` | n/a | R3F patterns | `.claude/skills/threejs-react-three-fiber` | Already installed |
| threejs-animation | project `.claude/skills` | n/a | Camera / motion | `.claude/skills/threejs-animation` | Already installed |
| threejs-interaction | project `.claude/skills` | n/a | Pointer / picks | `.claude/skills/threejs-interaction` | Already installed |
| threejs-textures | project `.claude/skills` | n/a | Texture budgets | `.claude/skills/threejs-textures` | Already installed |
| gsap-core / gsap-react / gsap-scrolltrigger / gsap-timeline / gsap-performance / gsap-plugins / gsap-utils | Official GSAP Cursor skills | high (vendor) | Scroll storytelling | `.claude/skills/gsap-*` | Already installed |
| webapp-testing | project `.claude/skills` | n/a | Playwright / visual QA | `.claude/skills/webapp-testing` | Already installed |
| canvas | Cursor agent skill | n/a | Durable artifacts | `$0/canvas` | Already installed |
| walkthrough-artifacts | Cursor agent skill | n/a | Screenshot evidence | `$0/walkthrough-artifacts` | Already installed |
| visualize | Cursor agent skill | n/a | Inline diagrams | `$0/visualize` | Already installed |

## Decision on further installs

- **MapLibre / mapping skills:** No high-quality dedicated Cursor skill package found that matched this repo’s Three.js-primary architecture. Chose OpenStreetMap Overpass → local ENU extrusion in Three.js instead of MapLibre-as-primary (see `DECISIONS.md`).
- **Did not install** duplicate abandoned “AI taste” skill repos; project already has `frontend-design` + `web-design-guidelines`.
- **Did not run** uninspected install scripts from third-party GitHub skill farms.

## How skills were used

- Karpathy: surgical replacement of procedural city with OSM loader; no speculative MapLibre rewrite of the whole stack.
- Three.js + shaders + performance: instanced OBB buildings, yaw attributes, fog/camera retarget for km-scale ENU.
- GSAP/scroll: preserved existing Lenis + ScrollTrigger architecture.
- Frontend design: copy/typography updated for real geography without SaaS card layouts.
- Webapp testing: Playwright visual QA in Phase H.
