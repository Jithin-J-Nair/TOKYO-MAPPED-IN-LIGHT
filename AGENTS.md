<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project: Tokyo Station, mapped in light — Lumen Atlas

Read before every task: `DECISIONS.md` and `README.md`.

Skills live in the global Cursor skills folder (`~/.cursor/skills`). Use them by name — do not vendor skill copies into this repo.

- Motion: global `gsap-core`, `gsap-scrolltrigger`, `gsap-react`, `gsap-performance`
- 3D: global `threejs-react-three-fiber`, `threejs-geometry`, `threejs-shaders`, `threejs-performance`, `threejs-materials`, `threejs-lighting`
- UI: global `frontend-design`, `web-design-guidelines`, `react-best-practices`
- QA: global `webapp-testing`
- Planning loops: global `agent-plan-orchestrate`, `agent-loop-design-check`, `agent-orch-add-feature`, `agent-orch-fix-defect`, `agent-eval-harness`

Rules:

- One persistent R3F `<Canvas>` in the root layout. Never unmount it.
- Phase 1 is Tokyo Station indoor wayfinding from MLIT open data only.
- No real organisation, brand, or line names in code, copy, commits, or data fields.
- Attribution footer: MLIT Tokyo Station indoor map open data (see README).
- `data/raw/` is gitignored. Only processed `public/data/station/` is committed.
- All animation: GSAP (`useGSAP` + context cleanup). Lenis drives scroll via `gsap.ticker`.
- No lorem. No fake metrics. No secrets in git. Brand as Lumen Atlas / ルーメンアトラス.
- `prefers-reduced-motion` and low GPU tier must always work.
- Commit after each milestone: `milestone-N: <summary>`.
- Never ask the user questions; use sensible defaults and log them in `DECISIONS.md`.
- Configure hooks once: `git config core.hooksPath .githooks`
