# Project: Tokyo Station, mapped in light — Lumen Atlas

Read before every task: `DECISIONS.md` and `README.md`.

Skills live in `~/.cursor/skills` (global). Use by name; do not vendor into the repo.

- GSAP: `gsap-core`, `gsap-scrolltrigger`, `gsap-react`, `gsap-performance`
- 3D: `threejs-react-three-fiber`, `threejs-shaders`, `threejs-postprocessing`, `threejs-performance`
- UI: `frontend-design`, `web-design-guidelines`
- Tests: `webapp-testing`

Rules:

- One persistent R3F `<Canvas>` in the root layout. Never unmount it.
- Phase 1: Tokyo Station indoor wayfinding from MLIT open data.
- No real organisation, brand, or line names in the repo.
- `data/raw/` gitignored; processed station JSON only under `public/data/station/`.
- All animation: GSAP (`useGSAP` + context cleanup). Lenis drives scroll via `gsap.ticker`.
- No lorem. No fake metrics. No secrets in git. Brand as Lumen Atlas / ルーメンアトラス.
- `prefers-reduced-motion` and low GPU tier must always work.
- Commit after each milestone: `milestone-N: <summary>`.
- Never ask the user questions; use sensible defaults and log them in `DECISIONS.md`.
